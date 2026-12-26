import { prefersReducedMotion } from '../lib/motion';

/** Leans the card towards the pointer. Mouse only: touch gets the press state in CSS. */
const tilt = (e) => {
  if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
  const box = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width - 0.5;
  const y = (e.clientY - box.top) / box.height - 0.5;
  e.currentTarget.style.setProperty('--tilt-x', `${-y * 14}deg`);
  e.currentTarget.style.setProperty('--tilt-y', `${x * 14}deg`);
};
const settle = (e) => {
  e.currentTarget.style.removeProperty('--tilt-x');
  e.currentTarget.style.removeProperty('--tilt-y');
};

/** Square member photo, or their initial. The outer box stays still so the hover area never shifts. */
const ProfilePhoto = ({ member, className = '', children }) => (
  <span className={`profile ${className}`} onPointerMove={tilt} onPointerLeave={settle}>
    <span className="profile-card">
      {member.portrait || member.image ? (
        <img src={member.portrait || member.image} alt="" width="480" height="480" loading="lazy" />
      ) : (
        <span aria-hidden="true" className="flex h-full items-center justify-center font-display text-2xl font-bold text-cobalt">
          {member.name.charAt(0)}
        </span>
      )}
      {children}
    </span>
  </span>
);

export default ProfilePhoto;
