// The name of a field, on one line with an icon or a control when it holds
// one, dimmed when its field or group is disabled. A directive on a native
// `<label>`.
import { computed, Directive, input } from "@angular/core";
import { cn } from "cn";

@Directive({
  selector: "label[appLabel]",
  host: {
    "data-slot": "label",
    "[class]": "classes()",
  },
})
class Label {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
      this.userClass(),
    ),
  );
}

export { Label };
