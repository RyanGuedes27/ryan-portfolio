# ryan-portfolio

Portfólio pessoal em **https://ryan.wrgdev.com**. Site estático, sem etapa de build:
o que está em `site/` é exatamente o que vai para o ar.

## Estrutura

```
site/               páginas, estilos, scripts e imagens
  index.html        página principal
  claro.html        variação clara (não linkada na home)
  rede.html         variação "rede" (não linkada na home)
  assets/           imagens, fontes Geist e Barlow Condensed e ícones
infra/template.yaml CloudFormation: S3 + CloudFront + certificado + DNS
scripts/deploy.sh   cria/atualiza a infra e envia o site
```

## Arquitetura

```
ryan.wrgdev.com ──► CloudFront ──► S3 (privado, acesso só pelo CloudFront)
```

Fica numa stack própria (`ryan-portfolio`), separada da stack `wrgdev` que serve o
wrgdev.com. As duas só compartilham a zona DNS do Route 53. Tudo em `us-east-1`,
porque o certificado usado pelo CloudFront precisa estar nessa região.

## Deploy

Pré-requisito: AWS CLI v2 autenticada na conta dona da zona `wrgdev.com`
(por exemplo, com `aws login`).

```bash
scripts/deploy.sh
```

A primeira execução leva cerca de 10 minutos (certificado e CloudFront). As
seguintes só enviam os arquivos alterados e limpam o cache do CloudFront.

O primeiro deploy (16/12/2026) foi feito pelo conector da AWS no Claude, sem a AWS CLI:
a stack foi criada direto do template e os arquivos subiram por links assinados do S3,
com o mesmo `Content-Type` e `Cache-Control` que o `deploy.sh` usa.

Para publicar em outro subdomínio: `DOMAIN=outro.wrgdev.com STACK=outro-nome scripts/deploy.sh`.

## Ver localmente

```bash
cd site && python3 -m http.server 8000    # http://localhost:8000
```
