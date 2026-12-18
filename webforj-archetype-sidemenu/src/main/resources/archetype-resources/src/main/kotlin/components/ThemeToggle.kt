#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.components

import com.webforj.App
import com.webforj.component.Composite
import com.webforj.component.html.elements.Div
import com.webforj.component.icons.TablerIcon
import com.webforj.concern.HasComponents
import com.webforj.kotlin.dsl.WebforjDsl
import com.webforj.kotlin.dsl.component.icons.iconButton
import com.webforj.kotlin.dsl.init

class ThemeToggle : Composite<Div>() {
  private val self = boundComponent

  init {
    self.apply {
      iconButton(TablerIcon.create(iconForTheme(App.getTheme()))) {
        onClick {
          val next = if ("dark" == App.getTheme()) "light" else "dark"
          App.setTheme(next)
          name = iconForTheme(next)
        }
      }
    }
  }
}

private fun iconForTheme(theme: String): String =
  if ("dark" == theme) "sun" else "moon"

/**
 * Adds a [ThemeToggle] that switches between the light and the dark theme to this container.
 *
 * ```
 * themeToggle {}
 * ```
 */
fun @WebforjDsl HasComponents.themeToggle(
  block: @WebforjDsl ThemeToggle.() -> Unit = {},
): ThemeToggle = init(ThemeToggle(), block)
