import { levelOf } from '../../lib/students';

const LevelTag = ({ strength, className = '' }) => {
  const level = levelOf(strength);
  return (
    <span className={`inline-block rounded-xl px-3 py-1 font-semibold text-ink ${className}`} style={{ background: level.color }}>
      {level.name}
    </span>
  );
};

export default LevelTag;
