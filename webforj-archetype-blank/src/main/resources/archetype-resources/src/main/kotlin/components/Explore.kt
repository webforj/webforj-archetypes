#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.components

import com.webforj.Page
import com.webforj.component.Composite
import com.webforj.component.button.ButtonTheme
import com.webforj.component.icons.TablerIcon
import com.webforj.component.layout.flexlayout.FlexAlignment
import com.webforj.component.layout.flexlayout.FlexDirection
import com.webforj.component.layout.flexlayout.FlexJustifyContent
import com.webforj.component.layout.flexlayout.FlexLayout
import com.webforj.concern.HasComponents
import com.webforj.kotlin.dsl.WebforjDsl
import com.webforj.kotlin.dsl.component.button.button
import com.webforj.kotlin.dsl.component.html.elements.h3
import com.webforj.kotlin.dsl.component.icons.tablerIcon
import com.webforj.kotlin.dsl.component.layout.flexlayout.flexLayout
import com.webforj.kotlin.dsl.init
import com.webforj.kotlin.extension.classNames
import com.webforj.kotlin.extension.em
import com.webforj.kotlin.extension.percent
import com.webforj.kotlin.extension.plusAssign
import com.webforj.kotlin.extension.px
import com.webforj.kotlin.extension.rem
import com.webforj.kotlin.extension.set
import com.webforj.kotlin.extension.styles
import com.webforj.kotlin.extension.suffixSlot

private const val DOCS_URL = "https://docs.webforj.com/docs/components/overview"

class Explore : Composite<FlexLayout>() {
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

        tablerIcon("sparkles") {
          styles["font-size"] = 3.rem
        }
      }

      h3("Ready to create an awesome UI?")

      button("Explore components", ButtonTheme.PRIMARY) {
        suffixSlot { TablerIcon.create("arrow-narrow-right") }
        onClick { Page.getCurrent().open(DOCS_URL, "_blank") }
      }
    }
  }
}

/**
 * Adds an [Explore] with a link to the component overview to this container.
 *
 * ```
 * explore {}
 * ```
 */
fun @WebforjDsl HasComponents.explore(
  block: @WebforjDsl Explore.() -> Unit = {},
): Explore = init(Explore(), block)
