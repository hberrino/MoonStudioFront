const icons = {
  calendar: <><rect x="6" y="8" width="28" height="26" rx="6" /><path d="M13 5v7m14-7v7M6 16h28M14 24l4 4 8-8" /></>,
  profile: <><circle cx="19" cy="13" r="7" /><path d="M6 34a13 13 0 0 1 26 0M31 6v8m-4-4h8" /></>,
  team: <><circle cx="15" cy="14" r="6" /><path d="M4 33a11 11 0 0 1 22 0M25 8a6 6 0 0 1 0 12m3 3q8 1 8 10" /></>,
  spark: <path d="M17 5Q18 20 31 21Q18 22 17 36Q16 22 3 21Q16 20 17 5ZM31 4v10m-5-5h10" />,
  camera: <><rect x="5" y="5" width="30" height="30" rx="9" /><circle cx="20" cy="20" r="7" /><circle cx="29" cy="11" r="1" fill="currentColor" /></>,
  check: <><circle cx="20" cy="20" r="15" /><path d="m12 20 6 6 11-12" /></>,
  back: <path d="M34 20H6m12-12L6 20l12 12" />,
};

export default function LunarAction({ children, icon, directions = false, className = "", ...props }) {
  const Tag = props.href ? "a" : "button";
  return (
    <Tag {...props} data-icon={icon} className={`lunar-action ${directions ? "lunar-map" : ""} ${className}`}>
      {icons[icon] ? (
        <svg className="lunar-emblem" viewBox="0 0 40 40" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {icons[icon]}
        </svg>
      ) : (
      <svg className="lunar-emblem" viewBox="0 0 40 40" fill="none" stroke="currentColor"
        strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
        {directions ? (
          <path d="M20 32C16 27 10 21 10 15a10 10 0 1 1 20 0c0 6-6 12-10 17ZM24 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z" />
        ) : (
          <path d="M23 6a14 14 0 1 0 11 19A13 13 0 0 1 23 6Z" fill="currentColor" fillOpacity=".18" />
        )}
        <g className="lunar-orbit">
          <ellipse cx="20" cy="21" rx="19" ry="7" transform="rotate(-28 20 21)" opacity=".55" strokeWidth=".9" />
          <path d="M32 6q0 5 5 5-5 0-5 5 0-5-5-5 5 0 5-5Z" fill="currentColor" strokeWidth=".8" />
        </g>
      </svg>
      )}
      {children}
      <svg className="lunar-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" aria-hidden="true">
        <path d="M5 19 19 5M6 5h13v13" />
      </svg>
    </Tag>
  );
}
