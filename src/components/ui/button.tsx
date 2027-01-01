import * as React from "react";
import { Slot as SlotPrimitive } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/ui";

const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
	{
		variants: {
			variant: {
				default: "bg-primary text-primary-foreground font-medium hover:bg-foreground",
				destructive: "border border-input bg-transparent text-destructive hover:bg-accent",
				outline: "border border-input bg-field hover:bg-secondary",
				secondary: "bg-secondary text-foreground border border-secondary-border",
				text: "bg-transparent hover:bg-accent",
				ghost: "bg-transparent hover:bg-accent",
				link: "text-primary underline-offset-4 hover:underline !p-0 !h-auto",
			},
			size: { default: "h-11 px-4", sm: "h-9 px-3 pointer-coarse:h-11", icon: "size-9 pointer-coarse:size-11", lg: "h-11 px-6" },
		},
		defaultVariants: { variant: "default", size: "default" },
	},
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> { asChild?: boolean }

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
	const Comp = asChild ? SlotPrimitive.Slot : "button";
	return <Comp type={type} className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = "Button";
export { Button, buttonVariants };
