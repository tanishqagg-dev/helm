// Stand-in for a local AI model's weights, for the "AI headroom" benchmark.
//
//   ballast <GiB> <passes> <seconds between passes>
//
// Allocates <GiB> of anonymous memory (like Metal/GPU buffers holding weights on
// Apple silicon's unified memory), fills all of it with random data ("load"), then does
// <passes> read passes over every byte of it (a token step streams all the weights, so
// it's memory-bandwidth-bound). Pages macOS compressed or swapped out make a pass slow.
// Prints one JSON object per line to stdout. Exits on SIGTERM/SIGINT, freeing it all.
// "grow" mode (see grow() below) adds memory step by step on command, for finding how
// large a model fits before macOS starts compressing or swapping it.
//
// Build: clang -O2 -o ballast ballast.c
#include <libproc.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <time.h>
#include <unistd.h>

static volatile sig_atomic_t stop = 0;
static void on_signal(int sig) { (void)sig; stop = 1; }

static double now_ms(void) {
  struct timespec ts;
  clock_gettime(CLOCK_MONOTONIC, &ts);
  return ts.tv_sec * 1e3 + ts.tv_nsec / 1e6;
}

static void report(const char* phase, double ms, double gib) {
  struct rusage_info_v4 ri;
  proc_pid_rusage(getpid(), RUSAGE_INFO_V4, (rusage_info_t*)&ri);
  printf("{\"phase\": \"%s\", \"ms\": %.1f, \"gib\": %.2f, \"resident_mb\": %.0f, "
         "\"footprint_mb\": %.0f, \"pageins\": %llu}\n",
         phase, ms, gib, ri.ri_resident_size / 1048576.0, ri.ri_phys_footprint / 1048576.0,
         (unsigned long long)ri.ri_pageins);
  fflush(stdout);
}

static uint64_t fill(uint64_t* w, size_t words, uint64_t x) {
  for (size_t i = 0; i < words && !stop; i++) {
    x ^= x << 13; x ^= x >> 7; x ^= x << 17;
    w[i] = x;
  }
  return x;
}

static uint64_t read_pass(const uint64_t* w, size_t words) {
  uint64_t sum = 0;
  for (size_t i = 0; i < words && !stop; i++) sum += w[i];
  return sum;
}

// ballast grow <start GiB> <step GiB> <max GiB>: fills <start>, then reads commands from
// stdin, one per line: "+" fills another <step>, "p" reads all of it once, "s" reports
// without touching anything, "q" exits.
// Each command answers with one JSON line. The caller decides when the model no longer fits.
static int grow(double start, double step, double max) {
  size_t cap = (size_t)(max * 1073741824.0);
  uint8_t* p = mmap(NULL, cap, PROT_READ | PROT_WRITE, MAP_ANON | MAP_PRIVATE, -1, 0);
  if (p == MAP_FAILED) {
    perror("mmap");
    return 1;
  }
  size_t used = (size_t)(start * 1073741824.0);
  uint64_t x = 0x9E3779B97F4A7C15ull;
  double t = now_ms();
  x = fill((uint64_t*)p, used / 8, x);
  report("load", now_ms() - t, used / 1073741824.0);
  char line[64];
  volatile uint64_t sink = 0;
  while (!stop && fgets(line, sizeof line, stdin)) {
    if (line[0] == '+') {
      size_t add = (size_t)(step * 1073741824.0);
      if (used + add > cap) add = cap - used;
      t = now_ms();
      x = fill((uint64_t*)(p + used), add / 8, x);
      used += add;
      report("grow", now_ms() - t, used / 1073741824.0);
    } else if (line[0] == 'p') {
      t = now_ms();
      sink += read_pass((const uint64_t*)p, used / 8);
      report("pass", now_ms() - t, used / 1073741824.0);
    } else if (line[0] == 's') {   // status only: how much is still resident since the last touch
      report("status", 0, used / 1073741824.0);
    } else if (line[0] == 'q') {
      break;
    }
  }
  munmap(p, cap);
  report("exit", 0, used / 1073741824.0);
  return (int)(sink & 0);
}

int main(int argc, char** argv) {
  signal(SIGTERM, on_signal);
  signal(SIGINT, on_signal);
  if (argc == 5 && argv[1][0] == 'g') return grow(atof(argv[2]), atof(argv[3]), atof(argv[4]));
  if (argc < 4) {
    fprintf(stderr, "usage: %s <GiB> <passes> <seconds between passes>\n"
                    "       %s grow <start GiB> <step GiB> <max GiB>\n", argv[0], argv[0]);
    return 2;
  }
  double gib = atof(argv[1]);
  int passes = atoi(argv[2]);
  double gap = atof(argv[3]);
  size_t size = (size_t)(gib * 1073741824.0);

  double t0 = now_ms();
  uint8_t* p = mmap(NULL, size, PROT_READ | PROT_WRITE, MAP_ANON | MAP_PRIVATE, -1, 0);
  if (p == MAP_FAILED) {
    perror("mmap");
    return 1;
  }
  // "Load the model": fill every byte with pseudo-random data. Real weights barely
  // compress, and macOS compresses before it swaps: an earlier version wrote 8 bytes per
  // 512 and left the rest zero, which compressed ~60:1, so 14 GiB took ~3 GiB of RAM and
  // the 2026-12-02 headroom run never saw memory pressure.
  uint64_t x = 0x9E3779B97F4A7C15ull;
  uint64_t* w = (uint64_t*)p;
  for (size_t i = 0, words = size / 8; i < words && !stop; i++) {
    x ^= x << 13; x ^= x >> 7; x ^= x << 17;
    w[i] = x;
  }
  report("load", now_ms() - t0, gib);

  volatile uint64_t sink = 0;
  for (int n = 0; n < passes && !stop; n++) {
    double t = now_ms();
    uint64_t sum = 0;
    const uint64_t* w = (const uint64_t*)p;
    size_t words = size / 8;
    for (size_t i = 0; i < words && !stop; i++) sum += w[i];
    sink += sum;
    report("pass", now_ms() - t, gib);
    for (double slept = 0; slept < gap && !stop; slept += 0.25) usleep(250000);
  }
  // Hold until told to stop, so the caller decides how long the pressure lasts.
  while (!stop) usleep(100000);
  munmap(p, size);
  report("exit", 0, gib);
  return (int)(sink & 0);
}
