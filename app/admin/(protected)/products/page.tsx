import ProductManager from "@/components/product-manager";
import { getProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ManageProductsPage() {
  const products = await getProducts();
  return (
    <>
      <div className="admin-page-heading">
        <div><p className="eyebrow">Catalogue</p><h1>Manage Products</h1></div>
        <span className="muted">Add and manage your sarees</span>
      </div>
      <ProductManager products={products} />
    </>
  );
}
