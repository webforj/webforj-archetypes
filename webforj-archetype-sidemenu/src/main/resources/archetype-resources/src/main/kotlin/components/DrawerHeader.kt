#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.components

import com.webforj.component.Composite
import com.webforj.component.layout.flexlayout.FlexDirection
import com.webforj.component.layout.flexlayout.FlexLayout
import com.webforj.concern.HasComponents
import com.webforj.kotlin.dsl.WebforjDsl
import com.webforj.kotlin.dsl.component.html.elements.h1
import com.webforj.kotlin.dsl.component.html.elements.paragraph
import com.webforj.kotlin.dsl.init
import com.webforj.kotlin.extension.set
import com.webforj.kotlin.extension.styles

class DrawerHeader : Composite<FlexLayout>() {
  private val self = boundComponent

  init {
    self.apply {
      direction = FlexDirection.COLUMN
      spacing = "0"

      h1("Acme CRM") {
        styles["margin"] = "0"
      }

      paragraph("john@acme.com") {
        styles["color"] = "var(--dwc-color-gray-text-light)"
        styles["font-size"] = "var(--dwc-font-size-xs)"
        styles["margin"] = "0"
      }
    }
  }
}

/**
 * Adds a [DrawerHeader] with the app name and the email of the user to this container.
 *
 * ```
 * drawerHeader {}
 * ```
 */
fun @WebforjDsl HasComponents.drawerHeader(
  block: @WebforjDsl DrawerHeader.() -> Unit = {},
): DrawerHeader = init(DrawerHeader(), block)
