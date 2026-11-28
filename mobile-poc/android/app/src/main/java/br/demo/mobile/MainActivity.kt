package br.demo.mobile

import android.app.Activity
import android.os.Bundle
import android.os.Build
import android.window.OnBackInvokedDispatcher
import android.net.Uri
import android.util.Log
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebResourceRequest
import android.widget.LinearLayout
import android.view.View

/** Renderiza destinos permitidos; não interpreta resultados de negócio. */
class MainActivity : Activity() {
    private val origem = "http://localhost:8081"
    private val caminhoContratacao = "/contratacao/"
    private lateinit var pagina: WebView
    private lateinit var painel: LinearLayout
    private var atual = ""
    private val pilha = mutableListOf<WebView>()

    override fun onCreate(estado: Bundle?) {
        super.onCreate(estado)
        painel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        setContentView(painel)
        val urlSalva = estado?.getString("url")
        abrir(
            urlSalva?.takeIf { permitido(Uri.parse(it)) }
                ?: "$origem$caminhoContratacao"
        )
        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT
            ) { voltar() }
        }
    }

    private fun permitido(uri: Uri): Boolean =
        uri.scheme == "http" &&
            uri.host == "localhost" &&
            uri.port == 8081

    private fun destino(uri: Uri): String? = when {
        uri.path == "/contratacao" ||
            uri.path?.startsWith("/contratacao/") == true -> "contratacao"
        uri.path == "/habilitacao" ||
            uri.path?.startsWith("/habilitacao/") == true -> "habilitacao"
        else -> null
    }

    private fun caminhoBase(destino: String): String =
        if (destino == "contratacao") caminhoContratacao else "/habilitacao/"

    private fun abrir(url: String, limparPilha: Boolean = false) {
        Log.d("NativeNav", "abrir called url=$url stack=${pilha.size}")
        if (!permitido(Uri.parse(url))) {
            Log.d("NativeNav", "abrir rejected: origin not allowed")
            return
        }
        if (limparPilha) {
            pilha.forEach { painel.removeView(it); it.stopLoading(); it.destroy() }
            pilha.clear()
        } else {
            pilha.lastOrNull()?.let { it.visibility = View.GONE; it.onPause() }
        }
        atual = url
        pagina = WebView(this)
        pagina.settings.javaScriptEnabled = true
        pagina.settings.domStorageEnabled = true
        pagina.settings.allowFileAccess = false
        pagina.settings.allowContentAccess = false
        pagina.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                Log.d(
                    "NativeNav",
                    "candidate main=${request.isForMainFrame} path=${uri.path} current=${view.url?.let { Uri.parse(it).path }}"
                )
                if (!request.isForMainFrame) return !permitido(uri)
                if (!permitido(uri)) {
                    Log.d("NativeNav", "blocked: origin not allowed")
                    return true
                }
                val appAtual = view.url?.let { destino(Uri.parse(it)) }
                    ?: run {
                        Log.d("NativeNav", "blocked: current path not mapped")
                        return true
                    }
                val appDestino = destino(uri) ?: run {
                    Log.d("NativeNav", "blocked: destination path not mapped")
                    return true
                }
                if (appDestino == appAtual) {
                    Log.d("NativeNav", "allowed: same MFE")
                    return false
                }

                if (uri.path != caminhoBase(appDestino)) {
                    Log.d("NativeNav", "blocked: destination is not MFE root")
                    return true
                }
                val alvo = Uri.parse(origem).buildUpon()
                    .path(caminhoBase(appDestino))
                for (chave in listOf("idTransacao", "idJornada")) {
                    uri.getQueryParameter(chave)?.let {
                        if (!it.matches(Regex("[a-zA-Z0-9-]{1,80}"))) return true
                        alvo.appendQueryParameter(chave, it)
                    }
                }
                val limpar = uri.getQueryParameter("limparPilha") == "true"
                Log.d("NativeNav", "opening new MFE: $appDestino")
                val url = alvo.build().toString()
                val posted = view.post {
                    Log.d("NativeNav", "posted MFE open url=$url")
                    abrir(url, limpar)
                }
                Log.d("NativeNav", "post accepted=$posted")
                return true
            }
        }
        painel.addView(pagina, LinearLayout.LayoutParams(-1, -1))
        pilha.add(pagina)
        Log.d("NativeNav", "loading url=$url stack=${pilha.size}")
        pagina.loadUrl(url)
    }

    override fun onSaveInstanceState(estado: Bundle) {
        estado.putString("url", pilha.lastOrNull()?.url ?: atual)
        super.onSaveInstanceState(estado)
    }

    override fun onDestroy() {
        pilha.forEach { painel.removeView(it); it.destroy() }
        pilha.clear()
        super.onDestroy()
    }

    @Deprecated("Compatibilidade com Activity")
    override fun onBackPressed() {
        voltar()
    }

    private fun voltar() {
        if (pagina.canGoBack()) {
            pagina.goBack()
            atual = pagina.url ?: atual
            return
        }
        if (pilha.size <= 1) { finish(); return }
        val topo = pilha.removeAt(pilha.lastIndex)
        painel.removeView(topo)
        topo.stopLoading()
        topo.destroy()
        pagina = pilha.last()
        pagina.visibility = View.VISIBLE
        pagina.onResume()
        atual = pagina.url ?: "$origem$caminhoContratacao"
    }
}

