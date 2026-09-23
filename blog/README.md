# Blog / LAB 001

Site estático: nenhum build ou backend adicional. Sirva a raiz do site (não esta pasta):

```sh
python3 -m http.server 8091 --bind 127.0.0.1
```

- Índice: `/blog/`
- Artigo: `/blog/sudoers-least-privilege-find-root/`
- O endereço antigo permanece disponível, com um link para a versão completa.
- Conteúdo, links, perguntas e código estão no HTML. JavaScript só adiciona o laboratório, cópia e progresso.
- As datas de publicação/modificação estão preparadas para 22/09/2026. Se publicar depois, ajustar as datas visíveis, metadados e sitemap juntos.
- Não foi criada uma capa editorial definitiva. O compartilhamento usa o banner existente; BlogPosting não anuncia uma imagem nova inexistente.

## Laboratório

`lab.js` observa a posição das seções `data-stage`. O painel sticky muda quando a seção chega à área de leitura. No celular, há demonstrações em fluxo normal; o terminal explorável fica após o texto. “Ocultar laboratório” desativa os dois formatos.

A exploração manual tem estado separado da narrativa: rolar não apaga o que o leitor digitou. `help` lista os comandos; `reset` reinicia; `corrigir` representa duas ações administrativas (retirar a regra e conceder ACL). Esse último é um controle didático, não um comando Linux. Só strings conhecidas são interpretadas; não existe execução de shell, eval ou envio de comandos pela rede.

## Verificação

Com o servidor ativo e um Chrome de teste com `--remote-debugging-port=9241`:

```sh
node tools/check-blog.mjs
```

Verifica cinco larguras, ausência de overflow, sincronização das etapas, simulação root/correção/reset, tratamento de entrada como texto, ocultação do painel e artigo completo sem JavaScript. Salva capturas em `/tmp/pedro-blog-*.png`.

Antes de publicar: conferir o texto com Pedro e confirmar a data. O deploy, canonicals no Medium/DEV.to e a solicitação de indexação no Search Console não são feitos por este código.
