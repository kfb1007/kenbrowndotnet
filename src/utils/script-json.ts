// JSON that is safe inside a <script> element, inline code or JSON-LD alike.
//
// JSON.stringify leaves `<`, `>` and `&` as-is, so a string containing
// `</script>` would close the element early and the rest would parse as HTML.
// Escaping them (and U+2028/U+2029, which older JS engines treat as line
// breaks) as \uXXXX keeps the value identical once parsed.
export function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
