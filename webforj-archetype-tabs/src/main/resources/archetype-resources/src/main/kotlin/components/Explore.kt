#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.components

import com.webforj.component.Composite
import com.webforj.component.Theme
import com.webforj.component.button.ButtonTheme
import com.webforj.component.icons.TablerIcon
import com.webforj.component.layout.flexlayout.FlexAlignment
import com.webforj.component.layout.flexlayout.FlexDirection
import com.webforj.component.layout.flexlayout.FlexJustifyContent
import com.webforj.component.layout.flexlayout.FlexLayout
import com.webforj.component.toast.Toast
import com.webforj.concern.HasComponents
import com.webforj.kotlin.dsl.WebforjDsl
import com.webforj.kotlin.dsl.component.button.button
import com.webforj.kotlin.dsl.component.html.elements.paragraph
import com.webforj.kotlin.dsl.component.icons.tablerIcon
import com.webforj.kotlin.dsl.component.layout.flexlayout.flexLayout
import com.webforj.kotlin.dsl.init
import com.webforj.kotlin.extension.classNames
import com.webforj.kotlin.extension.em
import com.webforj.kotlin.extension.percent
import com.webforj.kotlin.extension.plusAssign
import com.webforj.kotlin.extension.prefixSlot
import com.webforj.kotlin.extension.px
import com.webforj.kotlin.extension.rem
import com.webforj.kotlin.extension.set
import com.webforj.kotlin.extension.styles

class Explore(message: String, iconName: String, ctaLabel: String) : Composite<FlexLayout>() {
  private val self = boundComponent

  init {
    self.apply {
      classNames += "explore-component"
      direction = FlexDirection.COLUMN
      alignment = FlexAlignment.CENTER
      justifyContent = FlexJustifyContent.CENTER
      maxWidth = 400.px
      spacing = 0.75.em
      height = 100.percent
      styles["margin"] = "1em auto"
      styles["text-align"] = "center"

      flexLayout {
        alignment = FlexAlignment.CENTER
        justifyContent = FlexJustifyContent.CENTER
        styles["width"] = 6.rem
        styles["height"] = 6.rem
        styles["border-radius"] = 50.percent
        styles["background"] = "var(--dwc-color-primary-alt)"
        styles["color"] = "var(--dwc-color-on-primary-text-alt)"

        tablerIcon(iconName) {
          styles["font-size"] = 3.rem
        }
      }

      paragraph(message) {
        styles["color"] = "var(--dwc-color-gray-text-light)"
        styles["margin"] = "0"
      }

      button(ctaLabel, ButtonTheme.PRIMARY) {
        prefixSlot { TablerIcon.create("plus") }
        onClick {
          Toast.show("\"${symbol_dollar}ctaLabel\" is not wired up yet", 3000, Theme.INFO, Toast.Placement.BOTTOM_RIGHT)
        }
      }
    }
  }
}

/**
 * Adds an [Explore] that shows an empty state with a call to action to this container.
 *
 * ```
 * explore("Your feed is empty", "home", "Find people to follow") {}
 * ```
 */
fun @WebforjDsl HasComponents.explore(
  message: String,
  iconName: String,
  ctaLabel: String,
  block: @WebforjDsl Explore.() -> Unit = {},
): Explore = init(Explore(message, iconName, ctaLabel), block)
