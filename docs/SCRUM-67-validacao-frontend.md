# SCRUM-67 — validação manual do frontend

**Data:** 20/11/2026  
**Ambiente:** frontend local, com respostas da API simuladas e sem dados clínicos reais.

| Perfil | Ação “Registrar dose” | Modal | Histórico de doses |
| --- | --- | --- | --- |
| Administrador | Visível | Abriu | Visível |
| Vigilância Epidemiológica | Visível | Abriu | Visível |
| Profissional de Unidade | Oculta | Não abriu | Visível |

Também foi simulada uma falha `403` na gravação: a mensagem “Não foi possível registrar o evento de dose. Nenhuma alteração foi salva.” foi apresentada e o modal permaneceu aberto.

**Verificações automatizadas:** `npm run lint` e `npm run build` aprovados no diretório `frontend`.
