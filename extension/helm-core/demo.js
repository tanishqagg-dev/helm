// Demo mode for the agent panel: replays the prototype's scripted task (star
// the helm repo on GitHub) as if Hitch were sending it. It only produces panel
// state; it never opens, reads or clicks a page. Open panel.html?demo, or type
// /demo in the composer (/demo off to leave). ?demo=3 plays three times faster.
const TASK = 'Star the helm repo on GitHub'
const STOPPED = Symbol('stopped')

export function createDemo(onState, { speed = 1 } = {}) {
  const state = { hitch: 'ready', error: null, demo: true, agent: { name: 'Claude Code', model: 'Sonnet 5.5' }, task: null }
  let generation = 0
  let answer = null
  const publish = () => onState(structuredClone(state))
  const wait = (ms, run) => new Promise((resolve, reject) => setTimeout(() => run === generation ? resolve() : reject(STOPPED), ms / speed))

  async function play() {
    const run = ++generation
    const task = state.task = {
      id: `demo-${run}`, prompt: TASK, tab: { url: 'https://github.com/tanishqagg-dev/helm', title: 'tanishqagg-dev/helm' },
      phase: 'thinking', status: 'Working in github.com', steps: [], permission: null, summary: null, lastDecision: null,
      startedAt: Date.now(), endedAt: null
    }
    const step = (id, status, text, detail, mark) => {
      let item = task.steps.find(entry => entry.id === id)
      if (!item) task.steps.push(item = { id })
      Object.assign(item, { status }, text !== undefined && { text }, detail !== undefined && { detail }, mark && { mark })
      publish()
    }
    try {
      step('read', 'run', 'Reading the repo page', 'github.com/tanishqagg-dev/helm')
      await wait(2200, run)
      step('read', 'done')
      task.phase = 'working'
      step('signin', 'run', 'Starring needs a signed-in account. Opening sign-in', 'click · "Sign in"')
      await wait(1300, run)
      step('signin', 'done')
      await wait(350, run)
      step('user', 'run', 'Typing the username', 'input#login_field')
      await wait(1500, run)
      step('user', 'done')
      // The password moment: Claude asks, Helm fills, Claude never sees it.
      task.phase = 'waiting'
      task.status = 'Waiting for your OK'
      task.permission = { id: `demo-permission-${run}`, kind: 'password', origin: 'https://github.com', username: 'tanishqagg-dev' }
      step('password', 'wait', 'Needs your saved password for github.com', 'waiting for you')
      const decision = await new Promise(resolve => { answer = resolve })
      if (run !== generation) throw STOPPED
      task.permission = null
      task.lastDecision = decision
      if (decision === 'deny') {
        step('password', 'done', 'You said no. Claude stopped and did not sign in.', '')
        Object.assign(task, { phase: 'denied', status: 'Stopped', endedAt: Date.now() })
        publish()
        return
      }
      task.phase = 'working'
      task.status = 'Working in github.com'
      step('password', 'done', 'Helm filled your saved password',
        decision === 'always' ? 'Allowed for github.com from now on. Claude saw "••••••••"' : 'Claude saw "••••••••", never the password', 'key')
      await wait(400, run)
      step('submit', 'run', 'Signing in', 'click · "Sign in"')
      await wait(1300, run)
      step('submit', 'done')
      step('star', 'run', 'Starring tanishqagg-dev/helm', 'click · "Star"')
      await wait(1300, run)
      step('star', 'done')
      await wait(300, run)
      task.endedAt = Date.now()
      Object.assign(task, {
        phase: 'done',
        status: `Done in ${Math.max(1, Math.round((task.endedAt - task.startedAt) / 1000))} s`,
        summary: 'Starred tanishqagg-dev/helm. Signed in as tanishqagg-dev with your saved password. Claude never saw it: Helm filled the field itself.'
      })
      publish()
    } catch (error) {
      if (error !== STOPPED) throw error
    }
  }

  return {
    state,
    start() {
      publish()
      return play()
    },
    send(message) {
      switch (message?.type) {
        case 'task':
          if (!state.task || !['thinking', 'working', 'waiting'].includes(state.task.phase)) play()
          break
        case 'answer':
          if (state.task?.permission?.id === message.id) answer?.(message.decision)
          break
        case 'stop':
          if (state.task && ['thinking', 'working', 'waiting'].includes(state.task.phase)) {
            generation++
            answer?.('stop')
            Object.assign(state.task, { phase: 'stopped', status: 'Stopped by you', permission: null, endedAt: Date.now() })
            publish()
          }
          break
        case 'clear':
          state.task = null
          publish()
          break
      }
    },
    stop() {
      generation++
      answer?.('stop')
    }
  }
}
