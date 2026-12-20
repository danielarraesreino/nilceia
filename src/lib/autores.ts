/** Autores que têm página de perfil própria no site. */
const PAGINAS_DE_AUTOR: Record<string, string> = {
  'Alessandro Poeta': '/autores/alessandro-poeta',
  'Alessandro Aparecido da Silva': '/autores/alessandro-poeta',
};

/** Caminho da página do autor, ou undefined se ele não tiver uma. */
export function paginaDoAutor(nome?: string | null): string | undefined {
  if (!nome) return undefined;
  return PAGINAS_DE_AUTOR[nome.trim()];
}
