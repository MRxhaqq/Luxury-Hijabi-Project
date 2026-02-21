import { Routes, Route } from "react-router";
import { ProductDisplay } from "./components/ProductDisplay";
import { Checkout } from "./components/Checkout";
import { Orders } from "./components/Orders";
function App() {
  return (
    <>
      <Routes>
        <Route index element={<ProductDisplay />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
      </Routes>
    </>
  );
}

export default App;
