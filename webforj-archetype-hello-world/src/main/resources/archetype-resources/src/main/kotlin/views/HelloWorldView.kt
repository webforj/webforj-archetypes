#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.views

import com.webforj.component.Composite
import com.webforj.component.Theme
import com.webforj.component.button.ButtonTheme
import com.webforj.component.icons.FeatherIcon
import com.webforj.component.layout.flexlayout.FlexDirection
import com.webforj.component.layout.flexlayout.FlexLayout
import com.webforj.component.toast.Toast
import com.webforj.kotlin.dsl.component.button.button
import com.webforj.kotlin.dsl.component.field.textField
import com.webforj.kotlin.extension.prefixSlot
import com.webforj.kotlin.extension.px
import com.webforj.kotlin.extension.set
import com.webforj.kotlin.extension.styles
import com.webforj.router.annotation.Route

@Route("/")
class HelloWorldView : Composite<FlexLayout>() {
  private val self = boundComponent

  init {
    self.apply {
      direction = FlexDirection.COLUMN
      maxWidth = 300.px
      styles["margin"] = "1em auto"

      val hello = textField("What is your name?")

      button("Say Hello", ButtonTheme.PRIMARY) {
        prefixSlot { FeatherIcon.BELL.create() }
        onClick {
          Toast.show("Welcome to webforJ Starter ${symbol_dollar}{hello.value}!", Theme.GRAY)
        }
      }
    }
  }
}
