# Fontes de dados de instituições de saúde de Moçambique

## Fontes consultadas em 2026-12-25

- SISMA / MISAU — Master Facility List: https://sisma.misau.gov.mz/mfl/
  - O portal identifica-se como Ministry of Health / Health Unit Management System.
  - O conteúdo exige autenticação e não expõe um download público no HTML consultado.

- HDX / OCHA Mozambique — Mozambique - Health facilities: https://data.humdata.org/dataset/mozambique-health-facilities
  - Fonte declarada: SIS-MA, Mozambique Ministry of Health.
  - Período dos dados: 31 Dec 2017 - 31 Dec 2017.
  - Última modificação indicada: 21 Mar 2019.
  - Recursos públicos: XLSX e SHP.
  - Licença indicada pelo HDX: Public Domain / No restrictions (CC0).
  - Download XLSX: https://data.humdata.org/dataset/96a9e919-e09a-465c-8783-a5102cb6986d/resource/d172f2c7-ecba-4466-9997-d48b018093fe/download/mozambique-master-health-facility-list.xlsx
  - O dataset é útil para uma carga nacional inicial, mas precisa ser rotulado como histórico e validado/atualizado com o MISAU.

## Consulta Google Maps feita

Consulta: `hospitais e clínicas em Moçambique`, idioma `pt`, região `MZ`, 10 resultados.

A resposta retornou lugares sobretudo em Maputo/Matola, incluindo Sunshine Hospitals, Hospital Privado de Maputo, Clinicare, Clínica MS, Clínica AYAmed, ICOR, Maputo Central Hospital, Hospital do Olho Dr Agarwal e Shifaa Hospital. A resposta também trouxe links de atribuição do Google Maps, coordenadas e um resumo com avaliações, telefone, website e horários.

Limites observados:

- A ferramenta retorna no máximo 10 lugares por consulta.
- Uma consulta nacional não garante cobertura exaustiva e pode retornar duplicados/variações da mesma instituição.
- Google Places/Google Maps deve ser usado como pesquisa e enriquecimento sob demanda, com atribuição e link para o Google Maps; não copiar em massa fotos, avaliações e todo o conteúdo para uma base permanente.

## Decisão técnica

Não executar o importador `AdminMzImporter` em modo de varredura em massa do Google Maps. Esse fluxo percorre cidades x tipos e pode apagar dados MZ existentes, mas não garante cobertura completa, atualidade nem conformidade.

Para uma importação nacional, usar primeiro o dataset CC0 do HDX em uma fila de curadoria, mantendo `source`, data da importação e status `historical_needs_verification`. Usar Google Maps apenas quando um utilizador/administrador autenticado solicitar o enriquecimento de uma instituição específica, preservando o link de atribuição e evitando persistir fotos/avaliações sem uma base legal/licença apropriada.
