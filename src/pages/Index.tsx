import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import Field from "@/components/landing/Field";
import Story from "@/components/landing/Story";
import About from "@/components/landing/About";
import Prices from "@/components/landing/Prices";
import Quote from "@/components/landing/Quote";
import "@/components/landing/landing.css";
import "@/components/landing/story.css";
import "@/components/landing/hero.css";
import "@/components/landing/title.css";
import "@/components/landing/scenes.css";
import "@/components/landing/phone.css";

const Index = () => {
  const { hash } = useLocation();

  // quem chega por um link do menu do login (/#kit, /#contato) cai direto na seção
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="lp">
      <Navbar />
      <main>
        <Hero />
        <Story />
        <div className="lp-rest">
          <Field />
          <About />
          <Prices />
          <Quote />
        </div>
      </main>
    </div>
  );
};

export default Index;
