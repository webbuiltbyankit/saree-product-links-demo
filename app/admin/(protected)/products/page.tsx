import ProductManager from "@/components/product-manager";
export default function ManageProductsPage() {
  return (
    <>
      <div className="admin-page-heading">
        <div><p className="eyebrow">Catalogue</p><h1>Manage Products</h1></div>
        <span className="muted">Add and manage your sarees</span>
      </div>
      <ProductManager />
    </>
  );
}
