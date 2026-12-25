import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle2, ExternalLink, MapPin, ShieldCheck } from '@/components/icons/lucide-compat';

const HDX_DATASET = 'https://data.humdata.org/dataset/mozambique-health-facilities';
const SISMA_URL = 'https://sisma.misau.gov.mz/mfl/';

export default function AdminMzImporter() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-xl">
              <MapPin className="h-5 w-5" />
              Base nacional de saúde — Moçambique
            </CardTitle>
            <Badge variant="secondary">Curadoria obrigatória</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <div className="flex gap-3 rounded-md border border-amber-500/40 bg-amber-50 p-4 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              O antigo importador percorria centenas de cidades no Google Maps, podia apagar todos os registros MZ e não garantia cobertura completa. Esse fluxo foi removido para proteger os dados existentes, respeitar a atribuição do Google e evitar publicar informações desatualizadas como se fossem atuais.
            </p>
          </div>

          <section className="grid gap-4 md:grid-cols-2" aria-label="Fluxo de dados aprovado">
            <div className="rounded-md border p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                1. Fonte nacional de referência
              </div>
              <p className="text-muted-foreground">
                A lista histórica do SIS-MA/MISAU publicada no HDX contém cerca de 1.590 unidades, com nome, classificação, província, distrito e coordenadas. Ela entra como proposta pendente, identificada como histórica e sem apagar dados atuais.
              </p>
              <a className="mt-3 inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline" href={HDX_DATASET} target="_blank" rel="noreferrer">
                Abrir dataset HDX <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="rounded-md border p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                2. Verificação e enriquecimento
              </div>
              <p className="text-muted-foreground">
                Depois da importação, um administrador revisa cada proposta. Contactos, websites, horários e imagens só devem ser adicionados quando fornecidos pela instituição ou por uma fonte licenciada. O Google Maps fica reservado à pesquisa solicitada, com links e atribuição.
              </p>
              <a className="mt-3 inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline" href={SISMA_URL} target="_blank" rel="noreferrer">
                Consultar MFL do SISMA <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>

          <div className="rounded-md bg-muted/50 p-4 text-muted-foreground">
            <p className="font-medium text-foreground">Importação controlada</p>
            <p className="mt-1">
              Para evitar credenciais no navegador e cargas acidentais, a carga do XLSX é executada pelo script administrativo <code>scripts/import_mz_hdx_facilities.py</code>. O comando inicia em modo dry-run e só escreve com <code>--apply</code>, usando credenciais fornecidas por variáveis de ambiente. Todas as entradas continuam em <code>pending</code> para curadoria.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
