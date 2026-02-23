import { Routes, Route } from "react-router";
import { ProductDisplay } from "./components/ProductDisplay";
import { Checkout } from "./components/Checkout";
import { Orders } from "./components/Orders";
import { Login } from "./components/Login";
import { Signup } from "./components/Signup";
import { Favorites } from "./components/Favorites";
function App() {
  return (
    <>
      <Routes>
        <Route index element={<ProductDisplay />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/favorites" element={<Favorites />} />
      </Routes>
    </>
  );
}

export default App;
