// Full adder from two half adders (sample circuit full_adder_gates).
module half_adder(input logic a, b, output logic s, c);
  xor g1(s, a, b);
  and g2(c, a, b);
endmodule

module full_adder(input logic a, b, cin, output logic s, cout);
  logic s1, c1, c2;
  half_adder h1(.a(a), .b(b), .s(s1), .c(c1));
  half_adder h2(.a(s1), .b(cin), .s(s), .c(c2));
  assign cout = c1 | c2;
endmodule
