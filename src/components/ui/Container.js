// Page column. Side padding = hero inset + hero inner padding, so every section lines up with the hero text.
// Use `as` to render a different tag, e.g. <Container as="section">.
export default function Container({ as: Tag = "div", className = "", children, ...props }) {
  return (
    <Tag className={`w-full px-[calc(var(--spacing-inset)+var(--spacing-fp))] ${className}`} {...props}>
      {children}
    </Tag>
  );
}
