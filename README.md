[![Portfólio](capa.png)](https://lucas-costa-dev.netlify.app)

# Portfólio

**No ar:** [lucas-costa-dev.netlify.app](https://lucas-costa-dev.netlify.app)

Meu site pessoal. Conforme a pessoa rola, uma gosma colorida desce do alto da tela e monta cada habilidade em 3D.

**Tecnologias:** Astro, TypeScript, GSAP, Lenis, three.js, WebGL (GLSL), Blender

## O que tem de interessante

- **Gosma em WebGL:** um shader próprio, em `src/scripts/gl/gosma.ts`. A tela é dividida em ladrilhos e só os que têm gosma são desenhados. No meu computador, o custo caiu de cerca de 12 para 4 milissegundos por quadro.
- **Objetos em 3D:** cada objeto é montado em 49 etapas renderizadas no Blender e trocadas pela rolagem.
- **Celular com desenho próprio:** menu flutuante com uma lente de vidro que segue o dedo e sente o embalo do gesto. A refração é um shader em `src/scripts/gl/vidro.ts`, então não depende de recurso de um navegador só.
- **Todos os projetos:** no computador, faixas coloridas que abrem com o mouse, o teclado ou o toque.
- **Troca de página:** a mesma gosma cobre a tela na cor do projeto.
- **Acessível:** com "reduzir movimento" ligado, as animações saem e o conteúdo continua completo.
- **Formulário:** função própria na Netlify, com validação e proteção contra robôs, coberta por 28 testes.

## Rodar

Precisa de Node.js 22.23 ou mais novo.

```bash
npm install
npm run dev
```

```bash
npm test
npm run build
```

Os currículos e o telefone não ficam neste repositório.

## Minha parte

Defini o visual, os textos e cada animação, revisei e pedi os ajustes até aprovar. O código foi escrito com apoio de Claude Code.
