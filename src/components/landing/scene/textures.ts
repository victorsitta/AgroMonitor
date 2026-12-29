/** Texturas e geometrias do cenário, desenhadas aqui mesmo, sem baixar imagem de fora. */
import * as THREE from "three";

/** gerador determinístico: o cenário fica igual em toda visita */
export const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const draw = (width: number, height: number, paint: (ctx: CanvasRenderingContext2D, rnd: () => number) => void) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!, random(width + height * 3));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

const once = <T>(make: () => T) => {
  let value: T | undefined;
  return () => (value ??= make());
};

const gray = (v: number, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;

/** grão fino de terra e cascalho, para repetir no chão */
export const speckle = once(() => {
  const texture = draw(256, 256, (ctx, rnd) => {
    ctx.fillStyle = gray(222);
    ctx.fillRect(0, 0, 256, 256);
    // manchas largas de umidade e torrões, depois o cascalho fino
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = gray(rnd() > 0.5 ? 240 : 190, 0.25);
      ctx.beginPath();
      ctx.ellipse(rnd() * 256, rnd() * 256, 14 + rnd() * 40, 8 + rnd() * 24, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = gray(140 + rnd() * 115, 0.7);
      const s = 0.6 + rnd() * 2.4;
      ctx.fillRect(rnd() * 256, rnd() * 256, s, s);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
});

/** borda irregular do pátio, para o cascalho se misturar com o capim */
export const yardEdge = once(() =>
  draw(256, 256, (ctx, rnd) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 256, 256);
    const g = ctx.createRadialGradient(128, 128, 96, 128, 128, 126);
    g.addColorStop(0, "#fff");
    g.addColorStop(1, "#000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 96 + rnd() * 30;
      ctx.fillStyle = gray(rnd() > (r - 96) / 30 ? 255 : 0, 0.8);
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 1 + rnd() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }),
);

/** touceira de capim: lâminas claras, a cor vem de cada planta */
export const blades = once(() =>
  draw(128, 128, (ctx, rnd) => {
    ctx.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const x = 22 + rnd() * 84;
      const tip = x + (rnd() - 0.5) * 56;
      const top = 8 + rnd() * 62;
      ctx.strokeStyle = gray(170 + rnd() * 85);
      ctx.lineWidth = 2.5 + rnd() * 3;
      ctx.beginPath();
      ctx.moveTo(x, 132);
      ctx.quadraticCurveTo(x, (top + 128) / 2, tip, top);
      ctx.stroke();
    }
  }),
);

/** punhado de folhas, para montar as copas */
export const leaves = once(() =>
  draw(128, 128, (ctx, rnd) => {
    for (let i = 0; i < 190; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 56;
      ctx.fillStyle = gray(150 + rnd() * 105);
      ctx.beginPath();
      ctx.ellipse(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 3.5 + rnd() * 4, 1.8 + rnd() * 2, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }),
);

/** chapa galvanizada: painéis com a flor do zinco, emendas sobrepostas, fileiras de parafusos e escorrido de chuva */
export const sheet = once(() => {
  const texture = draw(2048, 1024, (ctx, rnd) => {
    const cols = 16;
    const rows = 4;
    const w = 2048 / cols;
    const h = 1024 / rows;
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        const g = 196 + rnd() * 34;
        ctx.fillStyle = `rgb(${g | 0},${(g + 3) | 0},${(g + 6) | 0})`;
        ctx.fillRect(x * w, y * h, w, h);
        // flor do zinco: manchas cristalinas claras e escuras dentro do painel
        for (let i = 0; i < 90; i++) {
          ctx.fillStyle = gray(rnd() > 0.5 ? 235 : 165, 0.05 + rnd() * 0.07);
          ctx.beginPath();
          const cx = x * w + rnd() * w;
          const cy = y * h + rnd() * h;
          ctx.moveTo(cx, cy);
          for (let k = 0; k < 5; k++) ctx.lineTo(cx + (rnd() - 0.5) * 60, cy + (rnd() - 0.5) * 60);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    // escorrido de chuva, do topo para baixo
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = gray(rnd() > 0.5 ? 245 : 110, 0.03 + rnd() * 0.06);
      ctx.fillRect(rnd() * 2048, rnd() * 1024, 1 + rnd() * 3, 40 + rnd() * 260);
    }
    // emendas: sombra de um lado, filete claro do outro
    for (let x = 0; x < cols; x++) {
      ctx.fillStyle = gray(110, 0.6);
      ctx.fillRect(x * w, 0, 3, 1024);
      ctx.fillStyle = gray(250, 0.5);
      ctx.fillRect(x * w + 3, 0, 1.5, 1024);
    }
    for (let y = 0; y <= rows; y++) {
      ctx.fillStyle = gray(100, 0.7);
      ctx.fillRect(0, y * h - 2, 2048, 4);
      ctx.fillStyle = gray(250, 0.5);
      ctx.fillRect(0, y * h + 2, 2048, 1.5);
    }
    // parafusos: cabeça clara com sombra embaixo
    for (let x = 0; x < cols; x++) {
      for (let y = 18; y < 1024; y += 30) {
        ctx.fillStyle = gray(80, 0.6);
        ctx.beginPath();
        ctx.arc(x * w + 12, y + 1.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = gray(240, 0.9);
        ctx.beginPath();
        ctx.arc(x * w + 12, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  texture.anisotropy = 16;
  return texture;
});

/** nervuras verticais da chapa, em relevo (só claro-escuro: vira bumpMap) */
export const ribs = once(() => {
  const texture = draw(64, 8, (ctx) => {
    for (let x = 0; x < 64; x++) {
      ctx.fillStyle = gray(128 + Math.sin((x / 64) * Math.PI * 2) * 110);
      ctx.fillRect(x, 0, 1, 8);
    }
  });
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
});

/** massa de milho vista de perto: grãos em forma de dente, ouro fosco puxando para âmbar, sombra escura entre eles e um brilho pequeno */
export const kernels = once(() => {
  const texture = draw(1024, 1024, (ctx, rnd) => {
    ctx.fillStyle = "#4d3514";
    ctx.fillRect(0, 0, 1024, 1024);
    const tooth = (w: number, h: number) => {
      // dente de milho: largo e arredondado em cima, estreitando para a ponta embaixo
      ctx.beginPath();
      ctx.moveTo(-w * 0.95, -h * 0.25);
      ctx.quadraticCurveTo(-w, -h * 1.05, 0, -h);
      ctx.quadraticCurveTo(w, -h * 1.05, w * 0.95, -h * 0.25);
      ctx.quadraticCurveTo(w * 0.7, h * 0.75, 0, h);
      ctx.quadraticCurveTo(-w * 0.7, h * 0.75, -w * 0.95, -h * 0.25);
      ctx.closePath();
    };
    const paint = (ox: number, oy: number) => {
      for (let i = 0; i < 5200; i++) {
        const x = ox + rnd() * 1024;
        const y = oy + rnd() * 1024;
        const a = rnd() * Math.PI * 2;
        const w = 9 + rnd() * 4;
        const h = 11 + rnd() * 5;
        // ouro fosco: pouca saturação, variando do palha ao âmbar
        const hue = 40 + rnd() * 9;
        const sat = 52 + rnd() * 18;
        const light = 46 + rnd() * 16;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        // sombra que o grão faz no vizinho
        ctx.fillStyle = "rgba(40, 24, 6, 0.55)";
        ctx.translate(1.6, 2.2);
        tooth(w * 1.05, h * 1.05);
        ctx.fill();
        ctx.translate(-1.6, -2.2);
        ctx.fillStyle = `hsl(${hue} ${sat}% ${light}%)`;
        tooth(w, h);
        ctx.fill();
        // lado da sombra e a cova no topo do dente
        ctx.fillStyle = "rgba(70, 40, 8, 0.28)";
        ctx.beginPath();
        ctx.ellipse(w * 0.3, h * 0.15, w * 0.55, h * 0.7, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(90, 55, 15, 0.35)";
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.55, w * 0.32, h * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        // brilho pequeno, de cera
        ctx.fillStyle = "rgba(255, 246, 220, 0.42)";
        ctx.beginPath();
        ctx.ellipse(-w * 0.32, -h * 0.2, w * 0.2, h * 0.14, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };
    // pinta deslocado nas quatro direções, para a emenda não aparecer ao repetir
    for (const ox of [-1024, 0]) for (const oy of [-1024, 0]) paint(ox, oy);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  return texture;
});

/** cópia de uma textura com outra repetição */
export const tiled = (make: () => THREE.Texture, x: number, y: number) => {
  const t = make().clone();
  t.repeat.set(x, y);
  t.needsUpdate = true;
  return t;
};

/**
 * Plano visível dos dois lados mantendo a mesma normal (cada triângulo vai nas duas ordens),
 * assim o verso da folha não fica escuro. Junta um plano por giro pedido.
 */
export const cards = (width: number, height: number, lift: number, turns: number[], normal: [number, number, number]) => {
  const position: number[] = [];
  const normals: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  turns.forEach((turn, i) => {
    const x = (Math.cos(turn) * width) / 2;
    const z = (Math.sin(turn) * width) / 2;
    position.push(-x, lift - height / 2, -z, x, lift - height / 2, z, x, lift + height / 2, z, -x, lift + height / 2, -z);
    for (let v = 0; v < 4; v++) normals.push(...normal);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    const n = i * 4;
    index.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
};
