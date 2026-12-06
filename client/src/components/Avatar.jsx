// Initials in a soft colour that is always the same for the same name
const hueFor = (name) => [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

export default function Avatar({ name = '?', size = 36 }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const hue = hueFor(name);
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.4, background: `hsl(${hue} 50% 86%)`, color: `hsl(${hue} 60% 24%)` }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
