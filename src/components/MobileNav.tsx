import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type Props = {
  label: string;
  links: { href: string; label: string }[];
  langLinks: { href: string; label: string; active: boolean }[];
};

export default function MobileNav({ label, links, langLinks }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="text-white hover:bg-white/10 hover:text-white md:hidden"
          aria-label={label}
        >
          <Menu className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72 border-l-white/10 bg-ink text-white">
        <SheetHeader>
          <SheetTitle className="font-serif text-xl text-white">
            Janas Reports <span className="text-eu">EU</span>
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-1 px-4">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-3 font-condensed text-lg font-medium hover:bg-white/10"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="mt-6 flex gap-2 px-7 font-condensed">
          {langLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              aria-current={l.active ? "page" : undefined}
              className={l.active ? "font-bold text-white underline underline-offset-4" : "text-white/60"}
            >
              {l.label}
            </a>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
