const DURATION = 850;
const STEPS = 16;

/** Sends a copy of the photo spinning from where it is into the bag icon in the header. */
export function flyToBag(photo) {
  const bag = document.querySelector('[data-bag]');
  if (!photo || !bag) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const from = photo.getBoundingClientRect();
  const to = bag.getBoundingClientRect();
  const size = Math.min(from.width, 300);
  const startX = from.left + from.width / 2;
  // The photo may be scrolled away, so start from the nearest visible height
  const startY = Math.min(Math.max(from.top + from.height / 2, 90), window.innerHeight - 90);
  const moveX = to.left + to.width / 2 - startX;
  const moveY = to.top + to.height / 2 - startY;

  const copy = new Image();
  copy.src = photo.currentSrc || photo.src;
  copy.alt = '';
  Object.assign(copy.style, {
    position: 'fixed',
    left: `${startX - size / 2}px`,
    top: `${startY - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: 'cover',
    borderRadius: '3px',
    zIndex: 70,
    pointerEvents: 'none',
  });
  // An open window sits above everything else on the page, so the copy has to go inside it
  (photo.closest('dialog') || document.body).append(copy);

  const frames = Array.from({ length: STEPS + 1 }, (_, step) => {
    const t = step / STEPS;
    const eased = t * t * (3 - 2 * t);
    const arc = Math.sin(t * Math.PI);
    return {
      transform: [
        'perspective(900px)',
        `translate(${moveX * eased}px, ${moveY * eased - arc * 70}px)`,
        `rotateY(${eased * 360}deg)`,
        `rotateZ(${arc * 14}deg)`,
        `scale(${1 - 0.91 * eased})`,
      ].join(' '),
      opacity: t > 0.94 ? 0 : 1,
    };
  });
  copy.animate(frames, { duration: DURATION }).finished.finally(() => {
    copy.remove();
    bag.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.35) rotate(-9deg)' },
        { transform: 'scale(0.94) rotate(4deg)' },
        { transform: 'scale(1)' },
      ],
      { duration: 480, easing: 'ease-out' }
    );
  });
}
