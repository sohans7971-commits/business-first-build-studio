import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const NONE = "__none__";

type Props = {
  id: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
};

/** A dropdown of fixed choices. A value saved earlier that is not in the list stays selectable. */
export function ChoiceSelect({ id, value, options, onChange }: Props) {
  const all = value !== "" && !options.includes(value) ? [value, ...options] : options;
  return (
    <Select value={value === "" ? NONE : value} onValueChange={(next) => onChange(next === NONE ? "" : next)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>— निवडा —</SelectItem>
        {all.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
