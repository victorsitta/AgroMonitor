import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "@/components/landing/Navbar";
import { preloadScreens } from "@/lib/lazyRetry";
import Notices from "./Notices";
import "@/components/landing/landing.css";
import "@/components/landing/title.css";
import "@/components/landing/scenes.css";
import "./auth.css";

/** Login e registro no mesmo desenho das telas do site: o quadro grande com a foto de um lado e o acesso do outro. */
const AuthLayout = () => {
  // enquanto a pessoa digita a senha, a plataforma já vai baixando
  useEffect(() => preloadScreens("app"), []);
  return (
    <div className="lp auth">
      <Navbar away />
      <main className="lp-scene flip in auth-main">
        <div className="lp-scene-in">
          <div className="lp-side">
            <Outlet />
          </div>
          <div className="lp-frame">
            <Notices />
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthLayout;
