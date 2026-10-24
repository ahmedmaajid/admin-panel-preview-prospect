import Container from "@/components/ui/Container";

// Shell shared by every product page: clears the fixed navbar and sets the page column.
export default function ProductLayout({ children }) {
  return (
    <main id="main" className="overflow-x-clip bg-white pt-[80px] pb-[clamp(96px,10vw,160px)] font-glacial text-[16px] [&_button]:font-montreal">
      <Container className="max-md:!px-3">{children}</Container>
    </main>
  );
}
