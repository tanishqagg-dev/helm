/**
 * After a step change, land keyboard and screen reader users on the new
 * step: its primary choice, marked [data-autofocus] (P6), otherwise its
 * title. A primary choice below the fold scrolls into view.
 */
export const focusStep = () => setTimeout(() => {
    const page = document.querySelector(".onboarding-page.visible");
    const choice = page?.querySelector<HTMLElement>("[data-autofocus]:not(:disabled)");
    const target = choice ?? page?.querySelector<HTMLElement>("h2, h1");
    target?.focus({ preventScroll: true });
    // Hidden inputs stand in for their whole row.
    (choice?.closest("label") ?? choice)?.scrollIntoView({ block: "nearest" });
}, 60);
