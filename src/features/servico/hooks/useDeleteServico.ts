import { excluirServico } from "@/features/servico/services/excluirServico.api";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useExcluirServico(uuid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const resultado = await excluirServico(uuid);

      if (!resultado.success) {
        if (resultado.status === 400) {
          throw resultado;
        }

        throw new Error(resultado.message);
      }

      return resultado;
    },

    meta: {
      loading: {
        titulo: "Aguarde um momento!",
        mensagem: "Estamos excluindo o serviço...",
      },
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["servicos"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["servicos", uuid],
      });
    },
  });
}
