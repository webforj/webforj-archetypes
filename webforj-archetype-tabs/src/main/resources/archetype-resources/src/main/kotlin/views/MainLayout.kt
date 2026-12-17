#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.views

import com.webforj.component.Composite
import com.webforj.component.Theme
import com.webforj.component.html.elements.H1
import com.webforj.component.icons.TablerIcon
import com.webforj.component.layout.applayout.AppLayout
import com.webforj.component.tabbedpane.TabbedPane
import com.webforj.component.tabbedpane.event.TabSelectEvent
import com.webforj.dispatcher.ListenerRegistration
import com.webforj.kotlin.dsl.component.html.elements.h1
import com.webforj.kotlin.dsl.component.layout.applayout.footerSlot
import com.webforj.kotlin.dsl.component.layout.applayout.headerSlot
import com.webforj.kotlin.dsl.component.tabbedpane.prefixSlot
import com.webforj.kotlin.dsl.component.tabbedpane.tab
import com.webforj.kotlin.dsl.component.tabbedpane.tabbedPane
import com.webforj.kotlin.dsl.component.toolbar.titleSlot
import com.webforj.kotlin.dsl.component.toolbar.toolbar
import com.webforj.kotlin.extension.classNames
import com.webforj.kotlin.extension.plusAssign
import com.webforj.router.Router
import com.webforj.router.annotation.FrameTitle
import com.webforj.router.annotation.Route
import com.webforj.router.event.NavigateEvent
import com.webforj.router.history.Location

private const val DEFAULT_VIEW = "home"

@Route
class MainLayout : Composite<AppLayout>() {
  private val self = boundComponent
  private lateinit var nav: TabbedPane
  private lateinit var title: H1
  private var tabSelectRegistration: ListenerRegistration<TabSelectEvent>? = null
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

      footerSlot {
        nav = tabbedPane {
          classNames += "app-nav"
          isBodyHidden = true
          isBorderless = true
          isSegment = true
          theme = Theme.PRIMARY
          placement = TabbedPane.Placement.BOTTOM
          alignment = TabbedPane.Alignment.CENTER

          tab("Home") {
            prefixSlot { TablerIcon.create("home") }
          }
          tab("Discover") {
            prefixSlot { TablerIcon.create("compass") }
          }
          tab("Activity") {
            prefixSlot { TablerIcon.create("bell") }
          }
          tab("Profile") {
            prefixSlot { TablerIcon.create("user") }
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
    setAppTitle(ev)
    setSelectedTab(ev)
  }

  private fun setAppTitle(ev: NavigateEvent) {
    val view = ev.context.allComponents.firstOrNull { it.javaClass.simpleName.endsWith("View") }
    if (view != null) {
      val frameTitle = view.javaClass.getAnnotation(FrameTitle::class.java)
      title.text = frameTitle?.value ?: ""
    }
  }

  private fun setSelectedTab(ev: NavigateEvent) {
    val path = ev.location.fullURI.substring(1).ifEmpty { DEFAULT_VIEW }
    val tab = nav.tabs.firstOrNull { it.text.lowercase() == path } ?: return

    // temporarily remove the listener to avoid history push
    tabSelectRegistration?.remove()
    nav.select(tab)
    tabSelectRegistration = nav.onSelect {
      Router.getCurrent().navigate(Location(it.tab.text.lowercase()))
    }
  }
}
