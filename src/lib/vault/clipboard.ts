/**
 * Secure clipboard utility with auto-clear
 */

let clearTimeout_: ReturnType<typeof setTimeout> | null = null;

export async function secureCopy(
  text: string,
  timeoutMs: number = 20000
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);

    // Clear any previous timeout
    if (clearTimeout_) {
      clearTimeout(clearTimeout_);
    }

    // Auto-clear clipboard after timeout
    clearTimeout_ = setTimeout(async () => {
      try {
        const current = await navigator.clipboard.readText();
        if (current === text) {
          await navigator.clipboard.writeText("");
        }
      } catch {
        // Clipboard read may fail if tab is not focused — that's OK
      }
      clearTimeout_ = null;
    }, timeoutMs);

    return true;
  } catch {
    // Fallback: execCommand (deprecated but works in some contexts)
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      return true;
    } catch {
      return false;
    }
  }
}
