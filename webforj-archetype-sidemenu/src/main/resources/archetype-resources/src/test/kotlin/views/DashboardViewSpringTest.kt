#set( $symbol_pound = '#' )
#set( $symbol_dollar = '$' )
#set( $symbol_escape = '\' )
package ${package}.views

import org.junit.jupiter.api.Assertions.assertTrue

import ${package}.Application

import com.webforj.automation.find.ComponentLocator
import com.webforj.component.html.elements.Paragraph
import com.webforj.testbed.WebforjTestbed
import com.webforj.testbed.annotation.WebforjTest
import org.junit.jupiter.api.Test
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.context.ActiveProfiles

@SpringBootTest
@ActiveProfiles("test")
@WebforjTest(app = Application::class)
class DashboardViewTest {

  @Test
  fun shouldShowTheExploreMessage(context: WebforjTestbed) {
    context.navigate(DashboardView::class.java)

    assertTrue(ComponentLocator.of(Paragraph::class.java).byText("Your dashboard is empty").isPresent())
  }
}
