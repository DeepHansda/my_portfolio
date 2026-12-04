import * as React from "react";
import MDEditor from "@uiw/react-md-editor";
import { useTheme } from "@/components/theme-provider";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  height?: number;
  placeholder?: string;
}

export function MarkdownEditor({
  value,
  onChange,
  disabled = false,
  height = 280,
  placeholder,
}: MarkdownEditorProps) {
  const { theme } = useTheme();
  const colorMode = React.useMemo(() => {
    if (theme === "dark" || theme === "light") return theme;
    if (typeof window !== "undefined") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    return "dark";
  }, [theme]);

  return (
    <div data-color-mode={colorMode} className="w-full overflow-hidden rounded-md">
      <MDEditor
        value={value}
        onChange={(val) => onChange(val ?? "")}
        height={height}
        preview="live"
        textareaProps={{
          disabled,
          placeholder,
        }}
      />
    </div>
  );
}
