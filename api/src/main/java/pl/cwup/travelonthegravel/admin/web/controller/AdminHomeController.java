package pl.cwup.travelonthegravel.admin.web.controller;

import java.security.Principal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class AdminHomeController {

    @GetMapping("/admin")
    public String home(Principal principal, Model model) {
        model.addAttribute("adminEmail", principal.getName());
        return "admin/index";
    }
}
