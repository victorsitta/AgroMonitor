import { toast } from "sonner";
import type { Contact } from "@/data/farm";

/** aviso de teste simulado: mostra para quem iria, na ordem configurada */
export function sendTestAlert(contacts: Contact[]) {
  toast.success("Aviso de teste enviado", {
    description: contacts.length
      ? `Para os contatos em ordem: ${contacts.map((c) => c.name).join(", ")}`
      : "Nenhum contato cadastrado: adicione um em Configurações.",
  });
}
