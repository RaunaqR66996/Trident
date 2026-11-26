import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export interface ToggleOption<T extends string> {
  readonly id: T;
  readonly label: string;
  readonly title?: string;
  readonly dotColor?: string;
  readonly keyHint?: string;
}

type ToggleGroupSingleProps<T extends string> = {
  mode: 'single';
  value: T;
  onChange: (id: T) => void;
};

type ToggleGroupMultiProps<T extends string> = {
  mode: 'multiple';
  activeIds: ReadonlySet<T> | Readonly<Record<T, boolean>>;
  onToggle: (id: T) => void;
};

type ToggleGroupProps<T extends string> = (
  | ToggleGroupSingleProps<T>
  | ToggleGroupMultiProps<T>
) & {
  options: readonly ToggleOption<T>[];
  columns?: 2 | 3 | 4;
  compact?: boolean;
  ariaLabel?: string;
  className?: string;
};

/** Reusable single-select or multi-select CAD toggle button group. */
export function ToggleGroup<T extends string>(props: ToggleGroupProps<T>) {
  const {
    options,
    columns = 2,
    compact = false,
    ariaLabel,
    className = '',
  } = props;

  const isSelected = (id: T): boolean => {
    if (props.mode === 'single') {
      return props.value === id;
    }
    if (props.activeIds instanceof Set) {
      return props.activeIds.has(id);
    }
    return Boolean((props.activeIds as Readonly<Record<T, boolean>>)[id]);
  };

  return (
    <div
      className={`cad-toggle-group cols-${columns} ${compact ? 'is-compact' : ''} ${className}`.trim()}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((opt) => {
        const active = isSelected(opt.id);
        return (
          <button
            key={opt.id}
            type="button"
            className={`cad-toggle-btn ${active ? 'is-active' : ''}`}
            aria-pressed={active}
            title={opt.title ?? opt.label}
            onClick={() => {
              if (props.mode === 'single') {
                props.onChange(opt.id);
              } else {
                props.onToggle(opt.id);
              }
            }}
          >
            {opt.dotColor && (
              <span
                className="cad-toggle-dot"
                style={{ backgroundColor: active ? opt.dotColor : '#cbd5e1' }}
                aria-hidden="true"
              />
            )}
            <span className="cad-toggle-label">{opt.label}</span>
            {opt.keyHint && <kbd className="cad-keyhint">{opt.keyHint}</kbd>}
          </button>
        );
      })}
    </div>
  );
}

interface AccordionSectionProps {
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}

/** Reusable collapsible accordion section preserving .rs-section contracts. */
export function AccordionSection({
  title,
  badge,
  defaultOpen = true,
  children,
  className = '',
}: AccordionSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className={`rs-section ${className}`.trim()} aria-label={title}>
      <button
        type="button"
        className="rs-section-toggle"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="rs-section-title-wrap">
          <span className="rs-section-title">{title}</span>
          {badge && <span className="rs-section-badge mono">{badge}</span>}
        </span>
        <span className="rs-chevron" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open && <div className="rs-section-body">{children}</div>}
    </section>
  );
}

interface DropdownMenuProps {
  label: string;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  align?: 'left' | 'right';
  active?: boolean;
  badge?: string;
  widthPx?: number;
  children: ReactNode;
}

/** Reusable CAD command-bar dropdown menu with outside-click and Escape handling. */
export function DropdownMenu({
  label,
  open,
  onToggle,
  onClose,
  align = 'left',
  active = false,
  badge,
  widthPx = 280,
  children,
}: DropdownMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (ev: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(ev.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, onClose]);

  return (
    <div ref={rootRef} className={`cad-dropdown ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className={`cad-bar-btn ${open || active ? 'is-active' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span>{label}</span>
        {badge && <span className="cad-bar-pill mono">{badge}</span>}
        <span className="cad-bar-caret" aria-hidden="true">
          {open ? '▴' : '▾'}
        </span>
      </button>

      {open && (
        <div
          className={`bim-panel cad-dropdown-menu align-${align}`}
          style={{ width: `${widthPx}px` }}
          role="menu"
          aria-label={`${label} menu`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function DropdownSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="cad-menu-section">
      <div className="cad-menu-heading">{title}</div>
      {children}
    </div>
  );
}

export function DropdownDivider() {
  return <div className="cad-menu-divider" role="separator" />;
}

interface DropdownItemProps {
  label: string;
  active?: boolean;
  checked?: boolean;
  keyHint?: string;
  detail?: string;
  onClick: () => void;
}

export function DropdownItem({
  label,
  active = false,
  checked,
  keyHint,
  detail,
  onClick,
}: DropdownItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`cad-menu-item ${active ? 'is-active' : ''}`}
      onClick={onClick}
    >
      <span className="cad-menu-item-main">
        {checked !== undefined && (
          <span className={`cad-check-box ${checked ? 'is-checked' : ''}`} aria-hidden="true">
            {checked ? '✓' : ''}
          </span>
        )}
        <span className="cad-menu-item-text">
          <span>{label}</span>
          {detail && <span className="cad-menu-item-detail">{detail}</span>}
        </span>
      </span>
      {keyHint && <kbd className="cad-keyhint">{keyHint}</kbd>}
    </button>
  );
}

interface PanelFlyoutProps {
  open: boolean;
  side: 'left' | 'right';
  title: string;
  eyebrow?: string;
  ariaLabel: string;
  widthPx?: number;
  offsetPx?: number;
  pinned: boolean;
  onTogglePin?: () => void;
  onClose: () => void;
  headerExtra?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Reusable collapsible and pinnable docked flyout panel with outside-click auto-dismissal when unpinned. */
export function PanelFlyout({
  open,
  side,
  title,
  eyebrow,
  ariaLabel,
  widthPx = 324,
  offsetPx = 10,
  pinned,
  onTogglePin,
  onClose,
  headerExtra,
  className = '',
  children,
}: PanelFlyoutProps) {
  const flyoutRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open || pinned) return;

    const handlePointerDown = (ev: PointerEvent) => {
      const targetEl = ev.target as HTMLElement | null;
      if (!targetEl) return;
      if (flyoutRef.current?.contains(targetEl)) return;
      if (
        targetEl.closest('[data-workspace-bar="true"]') ||
        targetEl.closest('[data-workspace-statusbar="true"]') ||
        targetEl.closest('.layout-editor-backdrop')
      ) {
        return;
      }
      onClose();
    };

    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open, pinned, onClose]);

  if (!open) {
    return null;
  }

  return (
    <aside
      ref={flyoutRef}
      className={`bim-panel cad-flyout side-${side} ${pinned ? 'is-pinned' : ''} ${className}`.trim()}
      style={{
        width: `${widthPx}px`,
        [side]: `${offsetPx}px`,
      }}
      aria-label={ariaLabel}
    >
      <div className="cad-flyout-header">
        <div className="cad-flyout-title-wrap">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h2 className="drawer-title">{title}</h2>
        </div>
        <div className="cad-flyout-actions">
          {headerExtra}
          {onTogglePin && (
            <button
              type="button"
              className={`mini-btn cad-pin-btn ${pinned ? 'primary' : ''}`}
              aria-pressed={pinned}
              title={pinned ? 'Unpin panel (click outside to auto-hide)' : 'Pin panel open'}
              onClick={onTogglePin}
            >
              {pinned ? 'Pinned' : 'Pin'}
            </button>
          )}
          <button
            type="button"
            className="mini-btn"
            aria-label={`Close ${title}`}
            onClick={onClose}
          >
            Hide
          </button>
        </div>
      </div>
      <div className="cad-flyout-body">{children}</div>
    </aside>
  );
}

interface ParameterInputProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

/** Reusable compact numeric parameter input control. */
export function ParameterInput({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: ParameterInputProps) {
  return (
    <label className="param-field cad-param-input">
      <span className="cad-param-head">
        <span>{label}</span>
        {unit && <span className="cad-param-unit mono">{unit}</span>}
      </span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (Number.isFinite(next)) {
            onChange(next);
          }
        }}
      />
    </label>
  );
}

interface ParameterSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formattedValue?: string;
  onChange: (value: number) => void;
}

/** Reusable compact parameter range slider with live formatted readout. */
export function ParameterSlider({
  label,
  value,
  min,
  max,
  step,
  formattedValue,
  onChange,
}: ParameterSliderProps) {
  return (
    <label className="cad-param-slider">
      <div className="cad-param-slider-head">
        <span>{label}</span>
        <span className="mono">{formattedValue ?? String(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
