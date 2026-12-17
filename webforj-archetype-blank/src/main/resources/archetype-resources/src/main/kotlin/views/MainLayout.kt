#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.views

import com.webforj.component.Composite
import com.webforj.component.html.elements.H1
import com.webforj.component.layout.applayout.AppLayout
import com.webforj.dispatcher.ListenerRegistration
import com.webforj.kotlin.dsl.component.html.elements.h1
import com.webforj.kotlin.dsl.component.layout.applayout.headerSlot
import com.webforj.kotlin.dsl.component.toolbar.titleSlot
import com.webforj.kotlin.dsl.component.toolbar.toolbar
import com.webforj.router.Router
import com.webforj.router.annotation.FrameTitle
import com.webforj.router.annotation.Route
import com.webforj.router.event.NavigateEvent

@Route
class MainLayout : Composite<AppLayout>() {
  private val self = boundComponent
  private lateinit var title: H1
  private var navigateRegistration: ListenerRegistration<NavigateEvent>? = null

  init {
    self.apply {
      drawerPlacement = AppLayout.DrawerPlacement.HIDDEN

      headerSlot {
        toolbar {
          titleSlot {
            title = h1()
          }
        }
      }
    }

    navigateRegistration = Router.getCurrent().onNavigate(this::onNavigate)
  }

  override fun onDidDestroy() {
    navigateRegistration?.remove()
  }

  private fun onNavigate(ev: NavigateEvent) {
    val view = ev.context.allComponents.firstOrNull { it.javaClass.simpleName.endsWith("View") }
    if (view != null) {
      val frameTitle = view.javaClass.getAnnotation(FrameTitle::class.java)
      title.text = frameTitle?.value ?: ""
    }
  }
}
