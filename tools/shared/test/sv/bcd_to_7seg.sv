// BCD to seven segments, behavioural (sample circuit bcd_to_7seg; codes 10 to 15 are not compared).
module bcd_to_7seg(input logic [3:0] bcd, output logic a, b, c, d, e, f, g);
  logic [6:0] seg;
  always_comb begin
    seg = 7'b0000000; // assigned before the case: a constant table with the default inside it becomes a ROM (see the test)
    case (bcd)
      4'd0: seg = 7'b1111110;
      4'd1: seg = 7'b0110000;
      4'd2: seg = 7'b1101101;
      4'd3: seg = 7'b1111001;
      4'd4: seg = 7'b0110011;
      4'd5: seg = 7'b1011011;
      4'd6: seg = 7'b1011111;
      4'd7: seg = 7'b1110000;
      4'd8: seg = 7'b1111111;
      4'd9: seg = 7'b1111011;
      default: ;
    endcase
  end
  assign a = seg[6];
  assign b = seg[5];
  assign c = seg[4];
  assign d = seg[3];
  assign e = seg[2];
  assign f = seg[1];
  assign g = seg[0];
endmodule
