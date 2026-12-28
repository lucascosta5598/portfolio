import perfil from '../data/perfil.json';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export { perfil };
export type Projeto = (typeof perfil.projetos)[number];
export type Tela = { src: string; alt: string; tipo: 'janela' | 'celular' | 'web' | 'video' | 'capa' | 'filme' | 'foto' | 'doc'; w: number; h: number; video?: string; barra?: boolean };
const DEMO = 'Novo visual em revisão, dados fictícios';
const cel = (n: string, alt: string): Tela => ({ src: `/projetos/tento/${n}.webp`, alt, tipo: 'celular', w: 720, h: 1600 });
const jan = (p: string, alt: string, h = 900): Tela => ({ src: `/projetos/${p}.webp`, alt, tipo: 'janela', w: 1440, h });
const web = (p: string, alt: string, h = 900): Tela => ({ src: `/projetos/${p}.webp`, alt, tipo: 'web', w: 1440, h });

const mapa: Record<string, { legenda: string; telas: Tela[] }> = {
  'ayco-lounge-car': { legenda: DEMO, telas: [jan('lounge/1-visao-geral', 'Visão geral da loja no AYCO Lounge Car', 1024), jan('lounge/2-estoque', 'Tela de estoque de veículos', 1024), jan('lounge/5-ficha', 'Ficha completa de um veículo', 1024), jan('lounge/3-vendas', 'Tela de vendas', 1024), jan('lounge/4-atendimento', 'Conversas de WhatsApp dentro do sistema', 1024)] },
  tento: { legenda: 'Tela real, dados de teste', telas: [cel('1-inicio', 'Início do Tento com o resumo do dia'), cel('3-radar', 'Radar de ofertas ativo'), cel('2-diario', 'Diário de ganhos da semana'), cel('4-metas', 'Metas e compromissos do mês'), cel('5-orcamento', 'Valor sugerido para corrida particular')] },
  nexotrader: { legenda: 'Projeto de interface, dados ilustrativos', telas: [jan('nexotrader/limpo/1-operacao', 'Tela de operação do NexoTrader', 960), jan('nexotrader/limpo/2-painel', 'Painel do NexoTrader'), jan('nexotrader/limpo/3-aprendizado', 'Tela de aprendizado do NexoTrader')].map((t) => ({ ...t, barra: false })) },
  'ayco-core': { legenda: DEMO, telas: [jan('core/1-visao-geral', 'Visão geral do AYCO Core Enterprise'), jan('core/2-perfil', 'Perfil de uma empresa cliente'), jan('core/4-produtos', 'Catálogo de produtos'), jan('core/3-conexoes', 'Configuração técnica das conexões')] },
  jumper: { legenda: 'Tela real, produtos de exemplo', telas: [jan('jumper/1-produtos', 'Lista de produtos do Jumper com a nota de cada um'), jan('jumper/2-visao-geral', 'Visão geral do Jumper com lucro, comissões e custos'), jan('jumper/3-integracoes', 'Tela de integrações do Jumper'), jan('jumper/4-configuracoes', 'Configurações do Jumper')] },
  liveloop: { legenda: 'Tela real, presentes simulados', telas: [{ ...jan('liveloop/1-laboratorio', 'Laboratório da cobra: o robô joga dentro do labirinto', 860), w: 1560 }, { ...jan('liveloop/2-simulador', 'Simulador de presentes do LiveLoop', 790), w: 1240 }] },
  'ayco-traker': { legenda: 'Simulação com dados fictícios', telas: [] },
  bancada: { legenda: 'Ilustração 3D', telas: [{ src: '/projetos/servicos/redes.webp', alt: 'Câmera, roteador e switch com cabos de rede, em 3D', tipo: 'foto', w: 1600, h: 1000 }] },
  'trafego-e-criativos': { legenda: 'Anúncio do Tento, valores ilustrativos', telas: [{ src: '/projetos/criativos/tento.webp', video: '/projetos/criativos/tento.mp4', alt: 'Anúncio animado do aplicativo Tento', tipo: 'filme', w: 1280, h: 720 }] },
  sites: { legenda: 'Páginas publicadas', telas: [web('sites/sabara', 'Site da Sabará Veículos'), web('sites/ayco', 'Site institucional da AYCO'), { ...web('sites/hinovare', 'Arte de abertura do site da Hinovare Imóveis', 960), tipo: 'foto' }, { ...web('sites/lara', 'Foto usada no site Lara Sthefany Beauty', 1333), w: 1000, tipo: 'foto' }] },
};
export const legendaDe = (slug: string) => mapa[slug]?.legenda ?? '';
export const telasDe = (slug: string) => (mapa[slug]?.telas ?? []).filter((t) => existsSync(join(process.cwd(), 'public', t.src)));
/** Gravação do aplicativo em uso, quando o arquivo existe */
export const demoDe = (slug: string) => { const v = `/projetos/${slug}/demo.mp4`; return existe(v) ? { v, poster: telasDe(slug)[0]?.src, legenda: 'Gravação do app, conta de demonstração' } : null; };
export const cv = { dev: '/curriculo/Lucas-Costa-Curriculo-Desenvolvimento.pdf', suporte: '/curriculo/Lucas-Costa-Curriculo-Suporte-e-Redes.pdf' };
export const existe = (p: string) => existsSync(join(process.cwd(), 'public', p));
/** Tinta ou branco, o que tiver leitura melhor sobre a cor do projeto */
export const textoSobre = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.2 ? '#fff' : '#07080b'; };
/** No celular o nome quebra linha: a maior palavra é que manda */
export const tamCelular = (t: string) => Math.min(19, 88 / (Math.max(...t.split(' ').map((p) => p.length)) * 0.6)).toFixed(2);
/** Tamanho do título para caber em uma linha, em vw */
export const tamTitulo = (t: string, max = 9.2, larg = 80) => Math.min(max, larg / (t.length * 0.555)).toFixed(2);
