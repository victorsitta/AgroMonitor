/**
 * As decisões puras da sincronização, separadas do banco para dar para testar.
 *
 * Cada store vira um documento em `farm_state` com um `version` que só sobe. O cliente guarda a
 * última versão que viu do servidor ("conhecida") e só grava em cima dela; se o servidor já passou
 * dessa versão (outra pessoa gravou), o cliente puxa em vez de sobrescrever.
 */

export type Decision = "puxar" | "gravar";
/** ao abrir: o que fazer com um documento que não está no servidor */
export type OpenDecision = "puxar" | "vazio";

export interface ServerDoc {
  version: number;
}

/**
 * ao abrir: o que existe no servidor manda; se não existe, o store fica VAZIO (nada do navegador
 * sobe sozinho: o exemplo nunca vai parar no banco). A primeira mudança do produtor é que grava.
 */
export function decideOnOpen(server: ServerDoc | null | undefined): OpenDecision {
  return server ? "puxar" : "vazio";
}

/** depois de uma mudança local: grava se o servidor ainda está na versão conhecida; senão puxa */
export function decideOnChange(known: number, server: ServerDoc | null | undefined): Decision {
  if (!server) return "gravar";
  return server.version > known ? "puxar" : "gravar";
}

/** a versão que a próxima gravação leva */
export const nextVersion = (known: number) => Math.max(0, Math.floor(known)) + 1;

export interface Debounced<A extends unknown[]> {
  /** agenda (ou reagenda) a chamada */
  call: (...args: A) => void;
  /** roda agora o que estava agendado */
  flush: () => void;
  /** esquece o que estava agendado */
  cancel: () => void;
  pending: () => boolean;
}

/** junta chamadas seguidas numa só, `ms` depois da última */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number): Debounced<A> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last: A | undefined;
  const cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    last = undefined;
  };
  const flush = () => {
    if (timer === undefined) return;
    const args = last as A;
    cancel();
    fn(...args);
  };
  return {
    call: (...args: A) => {
      last = args;
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(flush, ms);
    },
    flush,
    cancel,
    pending: () => timer !== undefined,
  };
}
