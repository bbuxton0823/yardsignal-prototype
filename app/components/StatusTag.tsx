type StatusTagProps = {
  label: string;
  tone?: "neutral" | "info" | "attention" | "approved";
};

export function StatusTag({ label, tone = "neutral" }: StatusTagProps) {
  return <span className={`status-tag status-tag--${tone}`}>{label.replaceAll("_", " ")}</span>;
}
