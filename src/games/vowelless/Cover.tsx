/** Card art: a vowelless phrase above the answer with its vowels lit. */
export function VowellessCover() {
  const top = ["CHC", "LT", "CK"];
  const answer = "CHOCOLATE CAKE";
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <text x="80" y="44" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="20" letterSpacing="1.5" fill="#f2f0ea">
        {top.join("  ")}
      </text>
      <text x="80" y="72" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11.5" letterSpacing="1">
        {[...answer].map((ch, i) => (
          <tspan key={i} fill={/[AEIOU]/.test(ch) ? "#a8cf6e" : "#85858f"}>
            {ch}
          </tspan>
        ))}
      </text>
    </svg>
  );
}
