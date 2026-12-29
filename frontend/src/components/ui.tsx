import type { ReactNode } from "react";
import { Checkbox, Modal, Tooltip } from "@heroui/react";

interface TipProps {
  content: ReactNode;
  children: ReactNode;
  isDisabled?: boolean;
  // Needed if the child is no button or can be disabled, as neither reacts to hovering
  wrap?: boolean;
}

/** Tooltip with an arrow that is shown without delay */
export function Tip({ content, children, isDisabled, wrap }: TipProps) {
  return (
    <Tooltip delay={0} closeDelay={100} isDisabled={isDisabled}>
      {wrap ? <Tooltip.Trigger>{children}</Tooltip.Trigger> : children}
      <Tooltip.Content showArrow>
        <Tooltip.Arrow />
        {content}
      </Tooltip.Content>
    </Tooltip>
  );
}

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  backdrop?: "opaque" | "blur";
}

/** Modal that is controlled by its parent */
export function Dialog({
  isOpen,
  onClose,
  title,
  children,
  footer,
  className = "",
  backdrop = "opaque",
}: DialogProps) {
  return (
    <Modal.Backdrop
      variant={backdrop}
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
    >
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog
          className={`bg-background border border-border max-w-full ${className}`}
        >
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading className="text-lg font-semibold text-inherit">
              {title}
            </Modal.Heading>
          </Modal.Header>
          <Modal.Body className="text-inherit">{children}</Modal.Body>
          {footer && <Modal.Footer>{footer}</Modal.Footer>}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

interface CheckProps {
  children: ReactNode;
  value?: string;
  isDisabled?: boolean;
  isSelected?: boolean;
  onChange?: (selected: boolean) => void;
}

/** Checkbox with its label */
export function Check({ children, ...props }: CheckProps) {
  return (
    <Checkbox {...props}>
      <Checkbox.Content>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        {children}
      </Checkbox.Content>
    </Checkbox>
  );
}
