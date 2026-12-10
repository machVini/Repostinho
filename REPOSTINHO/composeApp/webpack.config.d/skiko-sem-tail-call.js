/*
 * Liga o contorno do Safari 27.2 ao build web. O porquê está no `skiko-sem-tail-call.cjs`.
 *
 * O Gradle copia este trecho para dentro do webpack.config.js gerado em
 * `build/wasm/packages/REPOSTINHO-composeApp/`; é de lá que o caminho abaixo parte.
 */
;(function (config) {
    const loader = require("path").resolve(
        __dirname, "../../../../composeApp/webpack.config.d/skiko-sem-tail-call.cjs"
    );
    const { repassesRestantes } = require(loader);

    config.module.rules.push({ test: /[\\/]skiko\.mjs$/, loader });

    // Confere o resultado já minificado: o minificador poderia remontar a tail call.
    config.plugins.push({
        apply(compiler) {
            const { Compilation, WebpackError } = compiler.webpack;
            compiler.hooks.thisCompilation.tap("SkikoSemTailCall", (compilation) => {
                compilation.hooks.processAssets.tap(
                    { name: "SkikoSemTailCall", stage: Compilation.PROCESS_ASSETS_STAGE_REPORT },
                    (assets) => {
                        for (const [nome, asset] of Object.entries(assets)) {
                            if (!/\.m?js$/.test(nome)) continue;
                            const restantes = repassesRestantes(asset.source().toString());
                            if (restantes.length === 0) continue;
                            compilation.errors.push(new WebpackError(
                                `${nome}: ${restantes.length} chamada(s) do Skiko ainda em posição de ` +
                                `cauda, e o site abriria em branco no Safari 27.2. Ex.: ${restantes[0]}`
                            ));
                        }
                    }
                );
            });
        }
    });
})(config);
