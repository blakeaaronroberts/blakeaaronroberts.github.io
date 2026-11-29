// Full adder with continuous assignments (sample circuit full_adder_gates).
module full_adder(input logic a, b, cin, output logic s, cout);
  logic p;
  assign p = a ^ b;
  assign s = p ^ cin;
  assign cout = (a & b) | (p & cin);
endmodule
