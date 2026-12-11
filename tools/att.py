# simple attack maps (pins ignored), identical logic in the browser
N=[(1,2),(2,1),(-1,2),(-2,1),(1,-2),(2,-1),(-1,-2),(-2,-1)];K=[(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)]
def attacks(board):  # board: dict sq(0..63 from mover's view, rank*8+file) -> (type1..6, own bool); returns 128 list
    a=[0]*128
    for s,(t,own) in board.items():
        r,f=divmod(s,8);o=0 if own else 64;fw=1 if own else -1
        def mark(rr,ff):
            if 0<=rr<8 and 0<=ff<8: a[o+rr*8+ff]=1
        if t==1: mark(r+fw,f-1);mark(r+fw,f+1)
        elif t==2: [mark(r+dr,f+df) for dr,df in N]
        elif t==6: [mark(r+dr,f+df) for dr,df in K]
        else:
            dirs=([(1,0),(-1,0),(0,1),(0,-1)] if t in(4,5) else [])+([(1,1),(1,-1),(-1,1),(-1,-1)] if t in(3,5) else [])
            for dr,df in dirs:
                rr,ff=r+dr,f+df
                while 0<=rr<8 and 0<=ff<8:
                    a[o+rr*8+ff]=1
                    if rr*8+ff in board: break
                    rr+=dr;ff+=df
    return a
