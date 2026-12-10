/*
 * Loader do webpack que tira as chamadas do Skiko da posição de cauda.
 *
 * O Safari 27.2 entrega `NaN` no lugar de `0` ou `1` quando uma função Wasm com parâmetro
 * `f32`/`f64` é chamada por uma tail call em JS (https://webkit.org/b/329421). O
 * `skiko.mjs` repassa cada função do Skia exatamente assim, então o Compose media tudo
 * errado e o site abria em branco no iPhone — sem erro nenhum no console.
 *
 * Chamada dentro de `try` nunca é de cauda, e é só isso que muda: a função faz o mesmo.
 *
 * Pode sair quando a correção da Apple tiver chegado aos iPhones da rep. Apagar este
 * arquivo e o `skiko-sem-tail-call.js` desfaz tudo.
 */
"use strict";

/*
 * `(...a) => (X = loadedWasm._["X"])(...a)`, como o Skiko gera, e também o que o
 * minificador faz disso: `(...e)=>(y=m._.X)(...e)`.
 */
const REPASSE =
    /\(\.\.\.([\w$]+)\)\s*=>\s*\(\s*([\w$]+)\s*=\s*([\w$]+\._(?:\.[\w$]+|\[(["'])[\w$]+\4\]))\s*\)\s*\(\s*\.\.\.\1\s*\)/g;

/** Toda leitura de função do Skia, em qualquer formato: é o total que tem que ser trocado. */
const LEITURA = /loadedWasm\._\s*[.[]/g;

module.exports = function (fonte) {
    let trocados = 0;
    const codigo = fonte.replace(REPASSE, (_, args, nome, alvo) => {
        trocados++;
        return `(...${args}) => { try { return (${nome} = ${alvo})(...${args}) } catch (e) { throw e } }`;
    });

    // Se o Skiko mudar o formato, a troca deixa de pegar e a tela branca volta calada.
    // Melhor o build parar do que publicar isso.
    const esperados = (fonte.match(LEITURA) || []).length;
    if (trocados === 0 || trocados !== esperados) {
        throw new Error(
            `skiko.mjs: ${trocados} de ${esperados} repasses trocados. O formato mudou, ` +
            "e o contorno do Safari 27.2 (webpack.config.d/skiko-sem-tail-call.cjs) precisa ser revisto."
        );
    }
    return codigo;
};

module.exports.repassesRestantes = (codigo) => codigo.match(REPASSE) || [];
