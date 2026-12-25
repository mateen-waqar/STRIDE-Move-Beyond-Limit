/**
 * Spread on an element with the `tilt` class to lean its `tilt-plane` child towards the mouse.
 * Touch screens and people who ask for less motion get the flat version.
 */
export const tiltHandlers = {
  onPointerMove(event) {
    if (event.pointerType === 'touch') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const element = event.currentTarget;
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    element.style.setProperty('--tilt-y', `${x * 18}deg`);
    element.style.setProperty('--tilt-x', `${y * -14}deg`);
  },
  onPointerLeave(event) {
    event.currentTarget.style.removeProperty('--tilt-x');
    event.currentTarget.style.removeProperty('--tilt-y');
  },
};
