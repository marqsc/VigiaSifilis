# Repositories

Os repositórios de pacientes, casos e acompanhamentos clínicos encapsulam o
acesso parametrizado ao MySQL. As listas de doses, VDRLs e contatos são
consultadas por acompanhamento; doses e VDRLs usam upsert pela chave única da
tabela. Esses módulos são camada de persistência e ainda não registram rotas HTTP.
