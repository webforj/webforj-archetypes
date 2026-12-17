#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.views

import org.junit.jupiter.api.Assertions.assertEquals

import ${package}.Application

import com.webforj.automation.act.UserInteraction
import com.webforj.automation.find.ComponentLocator
import com.webforj.component.button.Button
import com.webforj.component.field.TextField
import com.webforj.component.toast.Toast
import com.webforj.testbed.WebforjTestbed
import com.webforj.testbed.annotation.WebforjTest
import org.junit.jupiter.api.Test
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.context.ActiveProfiles

@SpringBootTest
@ActiveProfiles("test")
@WebforjTest(app = Application::class)
class HelloWorldViewTest {

  @Test
  fun shouldGreetByName(context: WebforjTestbed) {
    context.navigate(HelloWorldView::class.java)

    UserInteraction.type(
      ComponentLocator.of(TextField::class.java).byLabel("What is your name?").locate(),
      "John Doe",
    )
    UserInteraction.click(ComponentLocator.of(Button::class.java).byText("Say Hello").locate())

    val toast = ComponentLocator.of(Toast::class.java).within(context.frame).locate()
    assertEquals("Welcome to webforJ Starter John Doe!", toast.text)
  }
}
