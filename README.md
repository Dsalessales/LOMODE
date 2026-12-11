# LOMODE — tema Shopify "Revista"

Tema próprio da LOMODE para a Shopify. O site funciona como uma revista: cada drop é uma **coleção**, cada peça é uma **página** e a loja fechada é a **capa da próxima coleção**. Regra única do site: cor quer dizer disponível, cinza quer dizer esgotado.

## O que tem no tema

| Parte | Arquivo | Como funciona |
| --- | --- | --- |
| Tela de carregamento | `snippets/entrada.liquid` | O L aparece sozinho, o nome LOMODE sai de dentro dele e a capa vira como página de revista. Só na primeira página da visita. |
| Abertura do drop | `sections/drop-acordeao.liquid` | Acordeão com as peças da coleção. Computador: colunas lado a lado. Celular: faixas empilhadas. Peça esgotada em cinza; coleção inteira esgotada fica toda cinza, uma faixa por vez. |
| Ver a coleção completa | `sections/main-collection.liquid` | Grade com fotos grandes (2 por linha no celular). |
| Página da peça | `sections/main-product.liquid` | Fotos grandes, "Coleção 01 / Pág. 03", preço, unidades restantes, tamanho, guia de medidas e botão fixo no celular. Esgotada: cinza e "Receba a próxima coleção". |
| Sobre nós | `sections/sobre-nos.liquid` | Frase-manifesto que acende ao rolar, texto e os 3 passos da coleção. |
| Vídeos em loop | `sections/videos-loop.liquid` | Dois vídeos curtos, sem som, sem clique. Sem vídeo, mostra a foto com movimento lento. |
| Grade do Instagram | `sections/instagram-grade.liquid` | 6 fotos escolhidas pela marca + "Siga @lomode.ofc". |
| Coleções anteriores | `sections/edicoes-anteriores.liquid` | Capas em cinza. Só aparece quando houver coleção cadastrada. |
| Receba a próxima coleção | `snippets/form-proxima-edicao.liquid` | A pessoa escolhe e-mail ou WhatsApp. |
| Loja fechada | `sections/capa-proxima-edicao.liquid` | Capa da próxima coleção com data e formulário. |
| Sacola | `sections/main-cart.liquid` | Simples; o pagamento segue para o checkout da Shopify (Mercado Pago). |

## Conectar à Shopify

1. Na Shopify: **Loja virtual → Temas → Adicionar tema → Conectar do GitHub**.
2. Escolha o repositório `Dsalessales/LOMODE` e a branch deste tema.
3. Cada commit nessa branch atualiza o tema na loja. Coleções feitas no editor da Shopify voltam para o GitHub como commits.

Pela linha de comando também funciona: `shopify theme dev --store sualoja.myshopify.com` para ver ao vivo e `shopify theme push` para enviar.

## Configurar a loja

1. **Coleção na Shopify:** crie a coleção "Coleção 01" com as peças, em **ordem manual**. A ordem da coleção é a numeração: a primeira vira a Pág. 01.
2. **Configurações do tema → Coleção em cartaz:** escolha a coleção, o número, o título e o mês da coleção.
3. **Tipo do produto:** preencha com Blazer, Calça, Camisa… É o que aparece em "Pág. 01 — Blazer".
4. **Estoque:** ative "Rastrear quantidade" nas variantes. As unidades restantes vêm daí.
5. **Metacampos de produto** (Configurações → Dados personalizados → Produtos), todos opcionais:

   | Metacampo | Tipo | Para quê |
   | --- | --- | --- |
   | `custom.tiragem` | Número inteiro | Mostra "12 de 30 restantes" |
   | `custom.linha` | Texto de uma linha | Frase curta no acordeão e na página da peça |
   | `custom.tecido` | Texto de várias linhas | Aba "Tecido" |
   | `custom.cuidados` | Texto de várias linhas | Aba "Cuidados" |
   | `custom.cor_faixa` | Cor | Cor da faixa da peça no acordeão (sem ele, usa as cores do tema) |

6. **Guia de medidas:** crie uma página com a tabela e escolha em **Configurações do tema → Peça**.
7. **Cores:** troque pela paleta da marca em **Configurações do tema → Cores**.
8. **Vídeos e fotos do Instagram:** envie no editor da home, nas seções "Vídeos em loop" e "Grade do Instagram".
9. **Pagamento:** configure o Mercado Pago em **Configurações → Pagamentos** (Pix e cartão).

## Entre um drop e outro (a partir da Coleção 02)

- **Loja fechada:** ligue **Configurações do tema → Coleção em cartaz → Loja fechada**. A home esconde o acordeão e mostra a capa da próxima coleção. A capa é editada na seção "Capa da próxima coleção".
- **Fechar tudo de verdade:** ative a senha da loja (**Preferências → Senha**). A página de senha usa a mesma capa, com o formulário.
- **Arquivo:** adicione a coleção que esgotou na seção "Coleções anteriores".

## Lista "Receba a próxima coleção"

- **E-mail:** a pessoa vira cliente da loja com a tag `proxima-edicao` e aceite de marketing. Para ver: **Clientes → filtrar pela tag**.
- **WhatsApp:** chega como mensagem de contato no e-mail da loja, com o número. Para disparar no WhatsApp, dá para trocar depois por um app de WhatsApp da Shopify.

## Fica para uma segunda fase

- Peça ficando cinza ao vivo, sem recarregar a página, quando esgota.
- Capa virando como página no dia em que a coleção abre.
